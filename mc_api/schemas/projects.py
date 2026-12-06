from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


CompletionStatus = Literal["Ongoing", "Completed"]


class ProjectCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str = Field(min_length=1)
    category: str = Field(min_length=1, max_length=100)
    country: str = Field(min_length=1, max_length=100)
    state: str = Field(min_length=1, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    city: str = Field(min_length=1, max_length=100)
    address: str | None = None
    client_name: str | None = Field(default=None, max_length=255)
    area_sqft: Decimal | None = Field(default=None, gt=0)
    completion_year: int | None = Field(default=None, ge=1, le=9999)
    completion_status: CompletionStatus
    is_active: bool = True

    @field_validator("title", "description", "category", "country", "state", "city")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value

    @field_validator("district", "address", "client_name")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        return value or None


class ProjectUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, min_length=1)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    country: str | None = Field(default=None, min_length=1, max_length=100)
    state: str | None = Field(default=None, min_length=1, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    city: str | None = Field(default=None, min_length=1, max_length=100)
    address: str | None = None
    client_name: str | None = Field(default=None, max_length=255)
    area_sqft: Decimal | None = Field(default=None, gt=0)
    completion_year: int | None = Field(default=None, ge=1, le=9999)
    completion_status: CompletionStatus | None = None
    is_active: bool | None = None

    @model_validator(mode="before")
    @classmethod
    def reject_null_for_non_nullable_fields(cls, value):
        if isinstance(value, dict):
            non_nullable = {
                "title",
                "description",
                "category",
                "country",
                "state",
                "city",
                "completion_status",
                "is_active",
            }
            null_fields = [
                field for field in non_nullable if field in value and value[field] is None
            ]
            if null_fields:
                raise ValueError(f"These fields cannot be null: {', '.join(null_fields)}")
        return value

    @field_validator(
        "title", "description", "category", "country", "state", "city"
    )
    @classmethod
    def strip_optional_required_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value

    @field_validator("district", "address", "client_name")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        return value or None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    slug: str
    description: str
    category: str
    country: str
    state: str
    district: str | None
    city: str
    address: str | None
    client_name: str | None
    area_sqft: Decimal | None
    completion_year: int | None
    completion_status: CompletionStatus
    cover_image: str | None
    images: list[str] | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ProjectPage(BaseModel):
    items: list[ProjectResponse]
    total: int
    page: int
    limit: int
    total_pages: int