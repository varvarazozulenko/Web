from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user
from app.api.permissions import require_roles
from app.database.connection import get_db
from app.models.attendance import AttendanceRecord
from app.models.student import Student
from app.models.user import User
from app.schemas.attendance import AttendanceCreate, AttendanceResponse

router = APIRouter(prefix="/attendance", tags=["Attendance"])
Session = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]
CanWrite = Annotated[User, Depends(require_roles("teacher", "tutor", "admin"))]


@router.get("", response_model=list[AttendanceResponse])
async def list_attendance(
    session: Session,
    current_user: CurrentUser,
    group_id: UUID | None = None,
    student_id: UUID | None = None,
    date_from: date | None = Query(default=None, alias="from"),
    date_to: date | None = Query(default=None, alias="to"),
):
    query = select(AttendanceRecord).join(Student).order_by(AttendanceRecord.lesson_date, AttendanceRecord.time)
    if group_id:
        query = query.where(Student.group_id == group_id)
    if student_id:
        query = query.where(AttendanceRecord.student_id == student_id)
    if date_from:
        query = query.where(AttendanceRecord.lesson_date >= date_from)
    if date_to:
        query = query.where(AttendanceRecord.lesson_date <= date_to)
    result = await session.execute(query)
    return result.scalars().all()


@router.post("", response_model=AttendanceResponse, status_code=status.HTTP_201_CREATED)
async def create_attendance(data: AttendanceCreate, session: Session, current_user: CanWrite):
    student = await session.get(Student, data.student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    record = AttendanceRecord(**data.model_dump())
    session.add(record)
    await session.commit()
    await session.refresh(record)
    return record
