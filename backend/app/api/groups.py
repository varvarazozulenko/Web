from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.permissions import require_roles
from app.api.dependencies import get_current_user
from app.database.connection import get_db
from app.models.group import Group
from app.models.student import Student
from app.models.user import User
from app.schemas.group import (
    GroupCreate,
    GroupResponse,
    GroupStudentsResponse,
)


router = APIRouter(prefix="/groups", tags=["Groups"])


AdminUser = Annotated[
    User,
    Depends(require_roles("admin")),
]
AuthenticatedUser = Annotated[User, Depends(get_current_user)]

DatabaseSession = Annotated[
    AsyncSession,
    Depends(get_db),
]


@router.post(
    "",
    response_model=GroupResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_group(
    data: GroupCreate,
    session: DatabaseSession,
    current_user: AdminUser,
):
    result = await session.execute(
        select(Group).where(Group.name == data.name)
    )

    if result.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Group with this name already exists",
        )

    group = Group(
        name=data.name,
        course=data.course,
        specialty=data.specialty,
    )

    session.add(group)

    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Group could not be created due to a data conflict",
        )

    await session.refresh(group)

    return group


@router.get(
    "",
    response_model=list[GroupResponse],
)
async def get_groups(
    session: DatabaseSession,
    current_user: AuthenticatedUser,
):
    result = await session.execute(
        select(Group).order_by(Group.course, Group.name)
    )

    return result.scalars().all()


@router.get(
    "/{group_id}",
    response_model=GroupResponse,
)
async def get_group(
    group_id: UUID,
    session: DatabaseSession,
    current_user: AuthenticatedUser,
):
    result = await session.execute(
        select(Group).where(Group.id == group_id)
    )

    group = result.scalar_one_or_none()

    if group is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    return group


@router.get(
    "/{group_id}/students",
    response_model=list[GroupStudentsResponse],
)
async def get_group_students(
    group_id: UUID,
    session: DatabaseSession,
    current_user: AuthenticatedUser,
):
    result = await session.execute(
        select(Group).where(Group.id == group_id)
    )

    group = result.scalar_one_or_none()

    if group is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    result = await session.execute(
        select(Student)
        .where(Student.group_id == group_id)
        .order_by(Student.full_name)
    )

    return result.scalars().all()
