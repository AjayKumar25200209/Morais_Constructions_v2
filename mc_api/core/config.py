import os
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import EmailStr, Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        # Resolve from this backend package, not the shell's working directory.
        # This also works when Uvicorn's reload worker starts in a child process.
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    database_url: str = Field(min_length=1)
    admin_email: EmailStr
    admin_password: SecretStr = Field(min_length=12)
    jwt_secret_key: SecretStr = Field(min_length=32)
    jwt_algorithm: Literal["HS256"] = "HS256"
    access_token_expire_minutes: int = Field(default=30, gt=0)
    aws_s3_bucket: str | None = None
    aws_region: str = "us-east-1"
    aws_s3_endpoint_url: str | None = None
    aws_s3_public_base_url: str | None = None
    aws_access_key_id: SecretStr | None = None
    aws_secret_access_key: SecretStr | None = None
    aws_s3_addressing_style: Literal["auto", "path", "virtual"] = "auto"


@lru_cache
def get_settings() -> Settings:
    env_file = BACKEND_DIR / ".env"
    if env_file.is_file():
        return Settings()

    required_environment = (
        "DATABASE_URL",
        "ADMIN_EMAIL",
        "ADMIN_PASSWORD",
        "JWT_SECRET_KEY",
    )
    missing = [name for name in required_environment if not os.getenv(name)]
    if missing:
        missing_names = ", ".join(missing)
        raise RuntimeError(
            f"Missing configuration: {missing_names}. Provide these values in "
            f"{env_file} for local development or inject them into the process/container."
        )

    # Docker and deployment platforms inject environment variables. Do not
    # require or copy a local .env file into the container image.
    return Settings(_env_file=None)


settings = get_settings()