from sqlalchemy import select

from app.database.connection import SessionLocal
from app.models.role import Role

INITIAL_ROLES = [
    {
        "id": "teacher",
        "title": "Преподаватель",
    },
    {
        "id": "tutor",
        "title": "Наставник",
    },
    {
        "id": "admin",
        "title": "Администратор",
    },
]


async def seed_roles() -> None:
    if SessionLocal is None:
        raise RuntimeError(
            "Database is not configured. Check DATABASE_URL."
        )

    async with SessionLocal() as session:
        for role_data in INITIAL_ROLES:
            result = await session.execute(
                select(Role).where(
                    Role.id == role_data["id"]
                )
            )

            role = result.scalar_one_or_none()

            if role is None:
                session.add(Role(**role_data))

        await session.commit()


if __name__ == "__main__":
    import asyncio

    asyncio.run(seed_roles())

    print("Roles initialized successfully!")
