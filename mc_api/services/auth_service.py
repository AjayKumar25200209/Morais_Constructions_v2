from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.database import get_db
from core.security import create_access_token, decode_access_token, verify_password
from models.admin import AdminUser
from schemas.auth import LoginRequest


bearer_scheme = HTTPBearer(auto_error=False)


def authenticate_admin(session: Session, credentials: LoginRequest) -> str:
    email = str(credentials.email).lower()
    admin = session.scalar(select(AdminUser).where(AdminUser.email == email))
    if (
        admin is None
        or not admin.is_active
        or not verify_password(
            credentials.password.get_secret_value(), admin.hashed_password
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return create_access_token(admin.email)


def get_current_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> str:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Bearer access token required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token(credentials.credentials)
    return payload["sub"]