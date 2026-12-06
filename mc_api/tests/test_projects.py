import unittest
from io import BytesIO
from uuid import uuid4
from unittest.mock import Mock, patch

from fastapi import HTTPException
from fastapi import UploadFile
from starlette.datastructures import Headers
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from models import Base, Project
from schemas.projects import ProjectCreate, ProjectUpdate
from core.config import settings
from services import project_image_service
from services.project_service import (
    create_project_record,
    list_projects,
    slug_base,
    update_project_record,
)


class ProjectServiceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(cls.engine)

    @classmethod
    def tearDownClass(cls) -> None:
        cls.engine.dispose()

    def setUp(self) -> None:
        self.session = Session(self.engine)
        self.session.query(Project).delete()
        self.session.commit()

    def tearDown(self) -> None:
        self.session.close()

    @staticmethod
    def project_data(**overrides) -> ProjectCreate:
        values = {
            "title": "Modern & Luxury Villa!",
            "description": "A completed test project",
            "category": "Architecture",
            "country": "United States",
            "state": "California",
            "district": "Orange County",
            "city": "Irvine",
            "completion_status": "Completed",
        }
        values.update(overrides)
        return ProjectCreate(**values)

    def test_slug_normalization_and_collision_suffix(self) -> None:
        self.assertEqual(slug_base(" Modern & Luxury Villa! "), "modern-luxury-villa")
        first = create_project_record(
            self.session, uuid4(), self.project_data(), None, []
        )
        second = create_project_record(
            self.session, uuid4(), self.project_data(), None, []
        )
        self.assertEqual(first.slug, "modern-luxury-villa")
        self.assertEqual(second.slug, "modern-luxury-villa-2")

    def test_location_and_pagination_filters(self) -> None:
        create_project_record(self.session, uuid4(), self.project_data(), None, [])
        create_project_record(
            self.session,
            uuid4(),
            self.project_data(
                title="Inactive Renovation",
                category="Renovation",
                city="San Diego",
                is_active=False,
            ),
            None,
            [],
        )

        page = list_projects(
            self.session,
            page=1,
            limit=1,
            is_active=True,
            category="architecture",
            country="united states",
            state="CALIFORNIA",
            district="orange county",
            city="irvine",
        )
        self.assertEqual(page.total, 1)
        self.assertEqual(page.page, 1)
        self.assertEqual(page.limit, 1)
        self.assertEqual(page.total_pages, 1)
        self.assertEqual(page.items[0].city, "Irvine")

        second_page = list_projects(
            self.session,
            page=2,
            limit=1,
            is_active=None,
            category=None,
            country=None,
            state=None,
            district=None,
            city=None,
        )
        self.assertEqual(second_page.total, 2)
        self.assertEqual(second_page.page, 2)
        self.assertEqual(second_page.total_pages, 2)

    def test_update_title_and_preserve_or_remove_gallery_images(self) -> None:
        image_url = "https://images.example.test/projects/example/images/one.png"
        project = create_project_record(
            self.session,
            uuid4(),
            self.project_data(),
            "https://images.example.test/projects/example/cover/cover.png",
            [image_url],
        )

        updated, removed = update_project_record(
            self.session,
            project,
            ProjectUpdate(title="Renovated Villa", is_active=False),
            cover_image=None,
            replace_cover=False,
            images=[],
            replace_images=False,
            images_to_remove=[],
        )
        self.assertEqual(updated.slug, "renovated-villa")
        self.assertFalse(updated.is_active)
        self.assertEqual(updated.images, [image_url])
        self.assertEqual(removed, [])

        updated, removed = update_project_record(
            self.session,
            updated,
            ProjectUpdate(),
            cover_image=None,
            replace_cover=False,
            images=[],
            replace_images=False,
            images_to_remove=[image_url],
        )
        self.assertIsNone(updated.images)
        self.assertEqual(removed, [image_url])

    def test_update_rejects_removing_unattached_image(self) -> None:
        project = create_project_record(
            self.session, uuid4(), self.project_data(), None, []
        )
        with self.assertRaises(HTTPException) as raised:
            update_project_record(
                self.session,
                project,
                ProjectUpdate(),
                cover_image=None,
                replace_cover=False,
                images=[],
                replace_images=False,
                images_to_remove=["https://foreign.example/image.png"],
            )
        self.assertEqual(raised.exception.status_code, 422)

    def test_non_nullable_project_fields_reject_null_updates(self) -> None:
        with self.assertRaises(ValueError):
            ProjectUpdate(is_active=None)

    @patch.object(settings, "aws_s3_bucket", "project-images-test")
    @patch.object(settings, "aws_region", "us-east-1")
    @patch.object(settings, "aws_s3_endpoint_url", None)
    @patch.object(settings, "aws_s3_public_base_url", None)
    def test_s3_upload_stores_only_a_public_url(self) -> None:
        client = Mock()
        with patch.object(project_image_service, "_s3_client", return_value=client):
            upload = UploadFile(
                file=BytesIO(b"\x89PNG\r\n\x1a\n" + b"test-image-content"),
                filename="cover.png",
                headers=Headers({"content-type": "image/png"}),
            )
            project_id = uuid4()
            public_url = project_image_service.upload_project_image(
                upload, project_id, "cover"
            )

        self.assertTrue(
            public_url.startswith(
                f"https://project-images-test.s3.us-east-1.amazonaws.com/projects/{project_id}/cover/"
            )
        )
        client.upload_fileobj.assert_called_once()
        self.assertEqual(client.upload_fileobj.call_args.args[1], "project-images-test")
        self.assertEqual(
            client.upload_fileobj.call_args.kwargs["ExtraArgs"],
            {"ContentType": "image/png"},
        )

    @patch.object(settings, "aws_s3_bucket", "project-images-test")
    @patch.object(settings, "aws_region", "us-east-1")
    @patch.object(settings, "aws_s3_endpoint_url", "http://localhost:4566")
    @patch.object(settings, "aws_s3_public_base_url", None)
    @patch.object(settings, "aws_access_key_id", None)
    @patch.object(settings, "aws_secret_access_key", None)
    @patch.object(settings, "aws_s3_addressing_style", "path")
    def test_s3_client_supports_localstack_options(self) -> None:
        client = Mock()
        with patch.object(project_image_service.boto3, "client", return_value=client) as create:
            project_image_service._s3_client()

        create.assert_called_once()
        args, kwargs = create.call_args
        self.assertEqual(args, ("s3",))
        self.assertEqual(kwargs["endpoint_url"], "http://localhost:4566")
        self.assertEqual(kwargs["region_name"], "us-east-1")
        self.assertEqual(kwargs["config"].s3["addressing_style"], "path")
        self.assertNotIn("aws_access_key_id", kwargs)
        self.assertNotIn("aws_secret_access_key", kwargs)

    @patch.object(settings, "aws_s3_bucket", "production-project-images")
    @patch.object(settings, "aws_region", "us-east-1")
    @patch.object(settings, "aws_s3_endpoint_url", "")
    @patch.object(settings, "aws_access_key_id", None)
    @patch.object(settings, "aws_secret_access_key", None)
    @patch.object(settings, "aws_s3_addressing_style", "auto")
    def test_blank_s3_endpoint_uses_standard_aws_endpoint(self) -> None:
        client = Mock()
        with patch.object(project_image_service.boto3, "client", return_value=client) as create:
            project_image_service._s3_client()

        args, kwargs = create.call_args
        self.assertEqual(args, ("s3",))
        self.assertNotIn("endpoint_url", kwargs)
        self.assertEqual(kwargs["region_name"], "us-east-1")

        project_id = uuid4()
        image_url = project_image_service._public_url(
            f"projects/{project_id}/cover/image.jpg"
        )
        self.assertTrue(
            image_url.startswith(
                f"https://production-project-images.s3.us-east-1.amazonaws.com/projects/{project_id}/"
            )
        )

    @patch.object(settings, "aws_s3_bucket", "production-project-images")
    @patch.object(settings, "aws_region", "us-east-1")
    @patch.object(settings, "aws_s3_endpoint_url", "   ")
    @patch.object(settings, "aws_access_key_id", None)
    @patch.object(settings, "aws_secret_access_key", None)
    @patch.object(settings, "aws_s3_addressing_style", "auto")
    def test_whitespace_s3_endpoint_is_omitted(self) -> None:
        client = Mock()
        with patch.object(project_image_service.boto3, "client", return_value=client) as create:
            project_image_service._s3_client()

        self.assertNotIn("endpoint_url", create.call_args.kwargs)

    @patch.object(settings, "aws_s3_bucket", "project-images-test")
    @patch.object(settings, "aws_region", "us-east-1")
    @patch.object(settings, "aws_s3_endpoint_url", "http://localhost:4566")
    @patch.object(settings, "aws_s3_public_base_url", None)
    def test_localstack_public_url_and_delete_key_use_path_style(self) -> None:
        project_id = uuid4()
        url = project_image_service._public_url(
            f"projects/{project_id}/cover/image.png"
        )
        self.assertEqual(
            url,
            "http://localhost:4566/project-images-test/"
            f"projects/{project_id}/cover/image.png",
        )
        key = project_image_service._object_key_from_public_url(url, project_id)
        self.assertEqual(key, f"projects/{project_id}/cover/image.png")

    @patch.object(settings, "aws_s3_bucket", "project-images-test")
    @patch.object(settings, "aws_region", "us-east-1")
    @patch.object(settings, "aws_s3_public_base_url", None)
    def test_s3_delete_rejects_urls_from_another_project(self) -> None:
        project_id = uuid4()
        other_id = uuid4()
        foreign_url = (
            "https://project-images-test.s3.us-east-1.amazonaws.com/"
            f"projects/{other_id}/cover/image.png"
        )
        with self.assertRaises(HTTPException) as raised:
            project_image_service.delete_project_images([foreign_url], project_id)
        self.assertEqual(raised.exception.status_code, 502)


if __name__ == "__main__":
    unittest.main()