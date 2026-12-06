from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from core.config import Settings, settings
from core.database import SessionLocal
from core.security import hash_password
from models.admin import AdminUser


def create_initial_admin(session: Session, config: Settings = settings) -> bool:
    email = str(config.admin_email).lower()
    existing_admin = session.scalar(
        select(AdminUser).where(AdminUser.email == email)
    )
    if existing_admin is not None:
        return False

    admin = AdminUser(
        email=email,
        hashed_password=hash_password(config.admin_password.get_secret_value()),
        is_active=True,
    )
    session.add(admin)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        if session.scalar(select(AdminUser).where(AdminUser.email == email)) is not None:
            return False
        raise
    return True


def main() -> None:
    with SessionLocal() as session:
        created = create_initial_admin(session)
    if created:
        print("Initial admin account created.")
    else:
        print("Initial admin account already exists; no changes made.")


if __name__ == "__main__":
    main()