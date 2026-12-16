import asyncio
import getpass

from sqlalchemy import select

from app.database.connection import SessionLocal
from app.core.security import hash_password
from app.models.user import User
from app.models.role import Role


async def main():
    email = input("Email администратора: ").strip().lower()
    password = getpass.getpass("Пароль администратора: ")
    full_name = input("ФИО администратора: ").strip()

    if not email or not full_name:
        raise ValueError("Email и ФИО обязательны.")

    if len(password) < 12:
        raise ValueError("Пароль должен содержать минимум 12 символов.")

    async with SessionLocal() as session:
        role_result = await session.execute(
            select(Role).where(Role.id == "admin")
        )
        admin_role = role_result.scalar_one_or_none()

        if admin_role is None:
            raise RuntimeError("Роль admin не найдена.")

        user_result = await session.execute(
            select(User).where(User.email == email)
        )

        if user_result.scalar_one_or_none() is not None:
            raise RuntimeError("Пользователь с таким email уже существует.")

        admin = User(
            email=email,
            password_hash=hash_password(password),
            full_name=full_name,
            role_id="admin",
        )

        session.add(admin)
        await session.commit()

        print(f"\nАдминистратор {email} успешно создан!")


if __name__ == "__main__":
    asyncio.run(main())
