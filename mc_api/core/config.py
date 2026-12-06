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
    if not env_file.is_file():
        raise RuntimeError(
            f"Missing environment file: {env_file}. "
            "From the mc_api directory, run "
            "Copy-Item .env.example .env, then edit .env with your real settings."
        )
    return Settings()


settings = get_settings()