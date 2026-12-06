from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from core.database import get_db
from schemas.auth import LoginRequest, TokenResponse
from services.auth_service import authenticate_admin, get_current_admin


router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/login", response_model=TokenResponse)
def login(credentials: LoginRequest, session: Session = Depends(get_db)) -> TokenResponse:
    access_token = authenticate_admin(session, credentials)
    return TokenResponse(access_token=access_token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(_: str = Depends(get_current_admin)) -> Response:
    """Acknowledge logout for a valid bearer token.

    JWT authentication is stateless, so the client must discard its token.
    This endpoint does not revoke an already-issued token server-side.
    """
    return Response(status_code=status.HTTP_204_NO_CONTENT)