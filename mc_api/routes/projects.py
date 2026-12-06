import json
import logging
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from core.database import get_db
from models.projects import Project
from schemas.projects import ProjectCreate, ProjectPage, ProjectResponse, ProjectUpdate
from services.auth_service import bearer_scheme, get_current_admin
from services.project_image_service import (
    delete_project_images,
    upload_project_image,
)
from services.project_service import (
    create_project_record,
    delete_project_record,
    get_project,
    list_projects,
    update_project_record,
)


logger = logging.getLogger(__name__)
router = APIRouter(prefix="/projects", tags=["projects"])


def optional_admin(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None, Depends(bearer_scheme)
    ],
) -> str | None:
    if credentials is None:
        return None
    return get_current_admin(credentials)


def _cleanup_uploaded_images(urls: list[str], project_id: UUID) -> None:
    if not urls:
        return
    try:
        delete_project_images(urls, project_id)
    except HTTPException:
        logger.exception("Could not clean up newly uploaded project images")


def _parse_images_to_remove(raw_urls: list[str] | None) -> list[str]:
    if not raw_urls:
        return []
    parsed: list[str] = []
    for raw_url in raw_urls:
        try:
            value = json.loads(raw_url)
        except json.JSONDecodeError:
            value = raw_url
        values = value if isinstance(value, list) else [value]
        if any(not isinstance(url, str) for url in values):
            raise HTTPException(
                status_code=422, detail="Invalid images_to_remove value"
            )
        parsed.extend(values)
    return list(dict.fromkeys(parsed))


def _upload_images(
    project_id: UUID,
    cover_file: UploadFile | None,
    image_files: list[UploadFile] | None,
) -> tuple[str | None, list[str]]:
    uploaded: list[str] = []
    try:
        if cover_file is not None and not cover_file.filename:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="A cover image file is required",
            )
        cover_url = None
        if cover_file is not None and cover_file.filename:
            cover_url = upload_project_image(cover_file, project_id, "cover")
            uploaded.append(cover_url)

        image_urls: list[str] = []
        for image_file in image_files or []:
            if image_file.filename:
                image_url = upload_project_image(image_file, project_id, "images")
                uploaded.append(image_url)
                image_urls.append(image_url)
        return cover_url, image_urls
    except Exception:
        _cleanup_uploaded_images(uploaded, project_id)
        raise


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    data: Annotated[ProjectCreate, Form()],
    cover_file: Annotated[UploadFile, File()],
    image_files: Annotated[list[UploadFile] | None, File()] = None,
    _: str = Depends(get_current_admin),
    session: Session = Depends(get_db),
) -> ProjectResponse:
    project_id = uuid4()
    cover_url, image_urls = _upload_images(project_id, cover_file, image_files)
    try:
        return create_project_record(
            session, project_id, data, cover_url, image_urls
        )
    except Exception:
        _cleanup_uploaded_images(
            image_urls + ([cover_url] if cover_url else []), project_id
        )
        raise


@router.get("", response_model=ProjectPage)
def get_projects(
    page: Annotated[int, Query(ge=1)] = 1,
    limit: Annotated[int, Query(ge=1, le=100)] = 10,
    is_active: bool | None = None,
    category: str | None = None,
    country: str | None = None,
    state: str | None = None,
    district: str | None = None,
    city: str | None = None,
    admin: str | None = Depends(optional_admin),
    session: Session = Depends(get_db),
) -> ProjectPage:
    if is_active is False and admin is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin bearer token required to view inactive projects",
            headers={"WWW-Authenticate": "Bearer"},
        )
    # Public requests see active records only. Authenticated admins see all records
    # unless they explicitly pass is_active=true or is_active=false.
    active_filter = is_active if is_active is not None else (None if admin else True)
    return list_projects(
        session,
        page=page,
        limit=limit,
        is_active=active_filter,
        category=category,
        country=country,
        state=state,
        district=district,
        city=city,
    )


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project_details(
    project_id: UUID,
    admin: str | None = Depends(optional_admin),
    session: Session = Depends(get_db),
) -> Project:
    project = get_project(session, project_id)
    if not project.is_active and admin is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: UUID,
    data: Annotated[ProjectUpdate, Form()],
    cover_file: Annotated[UploadFile | None, File()] = None,
    image_files: Annotated[list[UploadFile] | None, File()] = None,
    replace_images: Annotated[bool, Form()] = False,
    images_to_remove: Annotated[list[str] | None, Form()] = None,
    _: str = Depends(get_current_admin),
    session: Session = Depends(get_db),
) -> ProjectResponse:
    project = get_project(session, project_id)
    image_urls_to_remove = _parse_images_to_remove(images_to_remove)
    cover_url, image_urls = _upload_images(project_id, cover_file, image_files)
    try:
        updated_project, removed_urls = update_project_record(
            session,
            project,
            data,
            cover_image=cover_url,
            replace_cover=cover_file is not None and bool(cover_file.filename),
            images=image_urls,
            replace_images=replace_images,
            images_to_remove=image_urls_to_remove,
        )
    except Exception:
        _cleanup_uploaded_images(
            image_urls + ([cover_url] if cover_url else []), project_id
        )
        raise

    # Database changes are committed before obsolete S3 objects are removed. S3 and
    # PostgreSQL cannot share a transaction, so cleanup failures are logged for
    # operational follow-up while preserving the successfully updated project.
    if removed_urls:
        try:
            delete_project_images(removed_urls, project_id)
        except HTTPException:
            logger.exception("Could not remove superseded project images")
    return updated_project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: UUID,
    _: str = Depends(get_current_admin),
    session: Session = Depends(get_db),
) -> None:
    project = get_project(session, project_id)
    image_urls = list(project.images or [])
    if project.cover_image:
        image_urls.append(project.cover_image)

    # Delete the S3 objects first so an S3 failure leaves the DB record intact.
    delete_project_images(image_urls, project_id)
    delete_project_record(session, project)