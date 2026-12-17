import asyncio
from getpass import getpass

from sqlalchemy import select

from app.core.security import hash_password
from app.database.connection import SessionLocal
from app.models.role import Role
from app.models.user import User

async def create_admin() -> None:
    if SessionLocal is None:
        raise RuntimeError(
            "Database is not configured. Check DATABASE_URL."
        )

    email = input("Admin email: ").strip().lower()
    full_name = input("Admin full name: ").strip()

    password = getpass("Admin password: ")
    password_repeat = getpass("Repeat password: ")

    if password != password_repeat:
        print("Passwords do not match!")
        return

    if len(password) < 8:
        print("Password must contain at least 8 characters!")
        return

    async with SessionLocal() as session:
        result = await session.execute(
            select(User).where(User.email == email)
        )

        if result.scalar_one_or_none() is not None:
            print("User with this email already exists!")
            return

        result = await session.execute(
            select(Role).where(Role.id == "admin")
        )

        admin_role = result.scalar_one_or_none()

        if admin_role is None:
            print("Admin role not found. Run seed_roles first!")
            return

        admin = User(
            email=email,
            full_name=full_name,
            password_hash=hash_password(password),
            role_id="admin",
        )

        session.add(admin)
        await session.commit()

        print("Administrator created successfully!")

if __name__ == "__main__":
    asyncio.run(create_admin())
