import unittest
from uuid import uuid4

import jwt
from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from core.admin import create_initial_admin
from core.config import Settings, settings
from core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from models import AdminUser, Base
from models.projects import Project
from main import app
from routes.auth import login, logout as logout_endpoint
from schemas.auth import LoginRequest
from services.auth_service import authenticate_admin


class AuthenticationTests(unittest.TestCase):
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
        self.session.query(AdminUser).delete()
        self.session.query(Project).delete()
        self.session.commit()

    def tearDown(self) -> None:
        self.session.close()

    def test_password_is_argon2_hashed_and_verifiable(self) -> None:
        password = "A-long-test-password-123!"
        hashed = hash_password(password)
        self.assertTrue(hashed.startswith("$argon2id$"))
        self.assertTrue(verify_password(password, hashed))
        self.assertFalse(verify_password("wrong-password", hashed))

    def test_access_token_round_trip_and_signature_validation(self) -> None:
        token = create_access_token("admin@example.com")
        payload = decode_access_token(token)
        self.assertEqual(payload["sub"], "admin@example.com")
        self.assertEqual(payload["exp"] - payload["iat"], 30 * 60)

        with self.assertRaises(HTTPException) as raised:
            decode_access_token(token[:-1] + ("a" if token[-1] != "a" else "b"))
        self.assertEqual(raised.exception.status_code, 401)

    def test_expired_access_token_is_rejected(self) -> None:
        expired = jwt.encode(
            {"sub": "admin@example.com", "exp": 1},
            settings.jwt_secret_key.get_secret_value(),
            algorithm=settings.jwt_algorithm,
        )
        with self.assertRaises(HTTPException) as raised:
            decode_access_token(expired)
        self.assertEqual(raised.exception.status_code, 401)

    def test_initial_admin_is_created_once_with_hashed_password(self) -> None:
        test_settings = Settings(
            _env_file=None,
            database_url="sqlite://",
            admin_email="initial-admin@example.com",
            admin_password="Another-long-test-password-456!",
            jwt_secret_key="test-only-secret-key-that-is-at-least-32-characters",
        )

        self.assertTrue(create_initial_admin(self.session, test_settings))
        self.assertFalse(create_initial_admin(self.session, test_settings))

        admin = self.session.scalar(
            select(AdminUser).where(AdminUser.email == "initial-admin@example.com")
        )
        self.assertIsNotNone(admin)
        assert admin is not None
        self.assertNotEqual(
            admin.hashed_password,
            test_settings.admin_password.get_secret_value(),
        )
        self.assertTrue(
            verify_password(
                test_settings.admin_password.get_secret_value(), admin.hashed_password
            )
        )

    def test_login_service_returns_access_token(self) -> None:
        password = "A-long-test-password-789!"
        admin = AdminUser(
            email="login-admin@example.com",
            hashed_password=hash_password(password),
            is_active=True,
        )
        self.session.add(admin)
        self.session.commit()

        credentials = LoginRequest(email="login-admin@example.com", password=password)
        response = login(credentials, self.session)
        self.assertEqual(response.token_type, "bearer")
        self.assertEqual(set(response.model_dump()), {"access_token", "token_type"})
        self.assertNotIn("password", response.model_dump())
        self.assertNotIn("hashed_password", response.model_dump())
        access_token = response.access_token
        self.assertEqual(
            decode_access_token(access_token)["sub"], "login-admin@example.com"
        )
        self.assertIn("/auth/login", app.openapi()["paths"])

    def test_login_rejects_invalid_password(self) -> None:
        with self.assertRaises(HTTPException) as raised:
            authenticate_admin(
                self.session,
                LoginRequest(email="nobody@example.com", password="wrong-password"),
            )
        self.assertEqual(raised.exception.status_code, 401)

    def test_logout_acknowledges_valid_authenticated_request(self) -> None:
        response = logout_endpoint("admin@example.com")
        self.assertEqual(response.status_code, 204)
        operation = app.openapi()["paths"]["/auth/logout"]["post"]
        self.assertIn("security", operation)
        self.assertIn("204", operation["responses"])

    def test_project_slug_is_normalized_and_unique(self) -> None:
        from services.project_service import slug_base, unique_slug

        self.assertEqual(slug_base("  Modern & Luxury Villa!  "), "modern-luxury-villa")
        self.assertEqual(slug_base("!!!"), "project")

        first = Project(
            id=uuid4(),
            title="Modern Villa",
            slug="modern-villa",
            description="First test project",
            category="Architecture",
            country="Test Country",
            state="Test State",
            city="Test City",
            completion_status="Completed",
        )
        self.session.add(first)
        self.session.commit()
        self.assertEqual(unique_slug(self.session, "Modern Villa"), "modern-villa-2")
        self.assertEqual(
            unique_slug(self.session, "New Villa", exclude_id=first.id),
            "new-villa",
        )
        self.session.delete(first)
        self.session.commit()

    def test_project_update_preserves_omitted_images_and_changes_slug(self) -> None:
        from services.project_service import update_project_record
        from schemas.projects import ProjectUpdate

        project = Project(
            id=uuid4(),
            title="Original Villa",
            slug="original-villa",
            description="Project description",
            category="Architecture",
            country="Test Country",
            state="Test State",
            city="Test City",
            completion_status="Ongoing",
            images=["https://example.invalid/projects/original/images/a.png"],
        )
        self.session.add(project)
        self.session.commit()

        updated, removed = update_project_record(
            self.session,
            project,
            ProjectUpdate(title="Renovated Villa"),
            cover_image=None,
            replace_cover=False,
            images=[],
            replace_images=False,
            images_to_remove=[],
        )
        self.assertEqual(updated.slug, "renovated-villa")
        self.assertEqual(
            updated.images,
            ["https://example.invalid/projects/original/images/a.png"],
        )
        self.assertEqual(removed, [])
        self.session.delete(updated)
        self.session.commit()


if __name__ == "__main__":
    unittest.main()