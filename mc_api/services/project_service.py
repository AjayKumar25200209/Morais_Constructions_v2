import re
import unicodedata
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models.projects import Project
from schemas.projects import ProjectCreate, ProjectPage, ProjectUpdate


def slug_base(title: str) -> str:
    normalized = unicodedata.normalize("NFKD", title)
    ascii_title = normalized.encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_title.lower()).strip("-")
    return slug[:255].rstrip("-") or "project"


def unique_slug(session: Session, title: str, exclude_id: UUID | None = None) -> str:
    base = slug_base(title)
    candidate = base
    suffix = 2
    while True:
        query = select(Project.id).where(Project.slug == candidate)
        if exclude_id is not None:
            query = query.where(Project.id != exclude_id)
        if session.scalar(query) is None:
            return candidate
        suffix_text = f"-{suffix}"
        candidate = f"{base[: 255 - len(suffix_text)].rstrip('-')}{suffix_text}"
        suffix += 1


def create_project_record(
    session: Session,
    project_id: UUID,
    data: ProjectCreate,
    cover_image: str | None,
    images: list[str],
) -> Project:
    project = Project(
        id=project_id,
        **data.model_dump(),
        slug=unique_slug(session, data.title),
        cover_image=cover_image,
        images=images or None,
    )
    session.add(project)
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Project could not be saved because a unique value conflicted",
        ) from exc
    session.refresh(project)
    return project


def update_project_record(
    session: Session,
    project: Project,
    data: ProjectUpdate,
    *,
    cover_image: str | None,
    replace_cover: bool,
    images: list[str],
    replace_images: bool,
    images_to_remove: list[str],
) -> tuple[Project, list[str]]:
    old_images = list(project.images or [])
    old_cover = project.cover_image
    unknown_images = set(images_to_remove) - set(old_images)
    if unknown_images:
        raise HTTPException(
            status_code=422,
            detail="images_to_remove must contain URLs currently attached to this project",
        )
    updates = data.model_dump(exclude_unset=True)
    if (
        not updates
        and not replace_cover
        and not images
        and not replace_images
        and not images_to_remove
    ):
        return project, []
    for field, value in updates.items():
        if field == "title" and value != project.title:
            project.slug = unique_slug(session, value, exclude_id=project.id)
        setattr(project, field, value)

    if replace_cover:
        project.cover_image = cover_image
    if replace_images:
        new_images = list(dict.fromkeys(images))
    else:
        new_images = [url for url in old_images if url not in images_to_remove]
        new_images.extend(url for url in images if url not in new_images)
    project.images = new_images or None
    removed_urls = [url for url in old_images if url not in new_images]
    if replace_cover and old_cover and old_cover != cover_image:
        removed_urls.append(old_cover)

    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Project could not be updated because a unique value conflicted",
        ) from exc
    session.refresh(project)
    return project, removed_urls


def delete_project_record(session: Session, project: Project) -> list[str]:
    image_urls = list(project.images or [])
    if project.cover_image:
        image_urls.append(project.cover_image)
    try:
        session.delete(project)
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Project could not be deleted",
        ) from exc
    return image_urls


def get_project(session: Session, project_id: UUID) -> Project:
    project = session.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def list_projects(
    session: Session,
    *,
    page: int,
    limit: int,
    is_active: bool | None,
    category: str | None,
    country: str | None,
    state: str | None,
    district: str | None,
    city: str | None,
) -> ProjectPage:
    filters = []
    if is_active is not None:
        filters.append(Project.is_active.is_(is_active))
    for column, value in (
        (Project.category, category),
        (Project.country, country),
        (Project.state, state),
        (Project.district, district),
        (Project.city, city),
    ):
        if value:
            filters.append(func.lower(column) == value.strip().lower())

    total = session.scalar(select(func.count()).select_from(Project).where(*filters)) or 0
    projects = session.scalars(
        select(Project)
        .where(*filters)
        .order_by(Project.created_at.desc(), Project.id)
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return ProjectPage(
        items=list(projects),
        total=total,
        page=page,
        limit=limit,
        total_pages=(total + limit - 1) // limit,
    )