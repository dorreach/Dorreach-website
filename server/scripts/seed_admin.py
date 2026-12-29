"""Seed an initial admin user idempotently using server/.env values (or CLI overrides)."""

import argparse
import asyncio
import sys
from pathlib import Path

SERVER_ROOT = Path(__file__).resolve().parents[1]
if str(SERVER_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVER_ROOT))

from app.core.config import get_settings
from app.core.database import db_manager
from app.core.security import hash_password
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService
from app.shared.validators import normalize_email, normalize_phone


async def seed_admin(
    *,
    name: str,
    email: str | None,
    phone: str | None,
    password: str,
) -> None:
    await db_manager.connect()
    try:
        db = db_manager.get_database()
        users_service = UsersService(db)

        clean_email = normalize_email(email)
        clean_phone = normalize_phone(phone)
        if not clean_email and not clean_phone:
            raise ValueError("Provide at least an admin email or phone number.")

        existing = None
        if clean_email:
            existing = await users_service.find_by_email_raw(clean_email)
        if existing is None and clean_phone:
            existing = await users_service.find_by_phone_raw(clean_phone)

        if existing is not None:
            print(
                f"[seed_admin] Admin already exists: id={existing['_id']} "
                f"role={existing['role']} email={existing.get('email')} phone={existing.get('phone')}"
            )
            return

        password_hash = await hash_password(password)
        created = await users_service.create_user(
            name=name,
            email=clean_email,
            phone=clean_phone,
            password_hash=password_hash,
            role=UserRole.ADMIN,
        )
        print(
            f"[seed_admin] Created admin account: id={created['id']} "
            f"email={created.get('email')} phone={created.get('phone')}"
        )
    finally:
        await db_manager.close()


def main() -> None:
    settings = get_settings()
    parser = argparse.ArgumentParser(description="Seed initial DorReach admin account.")
    parser.add_argument("--name", default=settings.seed_admin_name)
    parser.add_argument("--email", default=settings.seed_admin_email)
    parser.add_argument("--phone", default=settings.seed_admin_phone)
    parser.add_argument("--password", default=settings.seed_admin_password)
    args = parser.parse_args()

    asyncio.run(
        seed_admin(
            name=args.name,
            email=args.email,
            phone=args.phone,
            password=args.password,
        )
    )


if __name__ == "__main__":
    main()
