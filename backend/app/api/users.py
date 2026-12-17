from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.permissions import require_roles
from app.core.security import hash_password
from app.database.connection import get_db
from app.models.role import Role
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse


router = APIRouter(prefix="/users", tags=["Users"])

AdminUser = Annotated[
    User,
    Depends(require_roles("admin")),
]

DatabaseSession = Annotated[
    AsyncSession,
    Depends(get_db),
]


@router.post(
    "",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_user(
    data: UserCreate,
    session: DatabaseSession,
    current_user: AdminUser,
):
    # Проверяем, существует ли пользователь с таким email.
    result = await session.execute(
        select(User).where(User.email == data.email)
    )

    if result.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="User with this email already exists",
        )

    # Проверяем существование указанной роли.
    result = await session.execute(
        select(Role).where(Role.id == data.role_id)
    )

    role = result.scalar_one_or_none()

    if role is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found",
        )

    # Создаём пользователя.
    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        full_name=data.full_name,
        role_id=data.role_id,
    )

    session.add(user)

    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="User could not be created due to a data conflict",
        )

    await session.refresh(user)

    return user


@router.get(
    "",
    response_model=list[UserResponse],
)
async def get_users(
    session: DatabaseSession,
    current_user: AdminUser,
):
    result = await session.execute(
        select(User).order_by(User.created_at.desc())
    )

    return result.scalars().all()


@router.get(
    "/{user_id}",
    response_model=UserResponse,
)
async def get_user(
    user_id: UUID,
    session: DatabaseSession,
    current_user: AdminUser,
):
    result = await session.execute(
        select(User).where(User.id == user_id)
    )

    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return user
