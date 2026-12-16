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
from app.schemas.student import StudentCreate, StudentResponse

router = APIRouter(prefix="/students", tags=["Students"])

AdminUser = Annotated[
    User,
    Depends(require_roles("admin")),
]

DatabaseSession = Annotated[
    AsyncSession,
    Depends(get_db),
]
AuthenticatedUser = Annotated[User, Depends(get_current_user)]

@router.post(
    "",
    response_model=StudentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_student(
    data: StudentCreate,
    session: DatabaseSession,
    current_user: AdminUser,
):
    result = await session.execute(
        select(Group).where(Group.id == data.group_id)
    )

    group = result.scalar_one_or_none()

    if group is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    student = Student(
        full_name=data.full_name,
        group_id=data.group_id,
    )

    session.add(student)

    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Student could not be created due to a data conflict",
        )

    await session.refresh(student)

    return student


@router.get(
    "",
    response_model=list[StudentResponse],
)
async def get_students(
    session: DatabaseSession,
    current_user: AuthenticatedUser,
):
    result = await session.execute(
        select(Student).order_by(Student.full_name)
    )

    return result.scalars().all()


@router.get(
    "/{student_id}",
    response_model=StudentResponse,
)
async def get_student(
    student_id: UUID,
    session: DatabaseSession,
    current_user: AuthenticatedUser,
):
    result = await session.execute(
        select(Student).where(Student.id == student_id)
    )

    student = result.scalar_one_or_none()

    if student is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    return student
