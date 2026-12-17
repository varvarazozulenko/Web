import pytest_asyncio

from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import (
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import StaticPool

from app.core.security import create_access_token, hash_password
from app.database.base import Base
from app.database.connection import get_db
from app.main import app
from app.models import Group, Role, Student, User


@pytest_asyncio.fixture
async def test_db():
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(
        bind=engine,
        expire_on_commit=False,
    )

    async def override_get_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    yield session_factory

    app.dependency_overrides.clear()
    await engine.dispose()


@pytest_asyncio.fixture
async def client(test_db):
    transport = ASGITransport(app=app)

    async with AsyncClient(
        transport=transport,
        base_url="http://test",
    ) as test_client:
        yield test_client


@pytest_asyncio.fixture
async def test_data(test_db):
    async with test_db() as session:
        roles = [
            Role(id="teacher", title="Преподаватель"),
            Role(id="tutor", title="Наставник"),
            Role(id="admin", title="Администратор"),
        ]

        session.add_all(roles)

        group = Group(
            name="Тестовая группа",
            course=2,
            specialty="Разработка ПО",
        )

        session.add(group)

        await session.flush()

        admin = User(
            email="admin@test.com",
            password_hash=hash_password("adminpassword"),
            full_name="Test Admin",
            role_id="admin",
        )

        teacher = User(
            email="teacher@test.com",
            password_hash=hash_password("teacherpassword"),
            full_name="Test Teacher",
            role_id="teacher",
        )

        student = Student(
            full_name="Test Student",
            group_id=group.id,
        )

        session.add_all([admin, teacher, student])

        await session.commit()

        await session.refresh(admin)
        await session.refresh(teacher)
        await session.refresh(student)
        await session.refresh(group)

        data = {
            "admin_id": str(admin.id),
            "teacher_id": str(teacher.id),
            "student_id": str(student.id),
            "group_id": str(group.id),
            "admin_token": create_access_token(str(admin.id)),
            "teacher_token": create_access_token(str(teacher.id)),
        }

    return data


@pytest_asyncio.fixture
async def auth_headers(test_data):
    return {
        "Authorization": f"Bearer {test_data['admin_token']}"
    }