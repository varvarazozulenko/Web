from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user
from app.api.permissions import require_roles
from app.database.connection import get_db
from app.models.performance import PerformanceRecord
from app.models.student import Student
from app.models.user import User
from app.schemas.performance import PerformanceCreate, PerformanceResponse

router = APIRouter(prefix="/performance", tags=["Performance"])
Session = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]
CanWrite = Annotated[User, Depends(require_roles("teacher", "tutor", "admin"))]


@router.get("", response_model=list[PerformanceResponse])
async def list_performance(
    session: Session,
    current_user: CurrentUser,
    group_id: UUID | None = None,
    student_id: UUID | None = None,
    checkpoint_status: str | None = Query(default=None, alias="status", pattern="^(submitted|pending|overdue)$"),
    date_from: date | None = Query(default=None, alias="from"),
    date_to: date | None = Query(default=None, alias="to"),
):
    query = select(PerformanceRecord).join(Student).order_by(PerformanceRecord.deadline, PerformanceRecord.subject)
    if group_id:
        query = query.where(Student.group_id == group_id)
    if student_id:
        query = query.where(PerformanceRecord.student_id == student_id)
    if checkpoint_status:
        query = query.where(PerformanceRecord.status == checkpoint_status)
    if date_from:
        query = query.where(PerformanceRecord.deadline >= date_from)
    if date_to:
        query = query.where(PerformanceRecord.deadline <= date_to)
    result = await session.execute(query)
    return result.scalars().all()


@router.post("", response_model=PerformanceResponse, status_code=status.HTTP_201_CREATED)
async def create_performance(data: PerformanceCreate, session: Session, current_user: CanWrite):
    if await session.get(Student, data.student_id) is None:
        raise HTTPException(status_code=404, detail="Student not found")
    record = PerformanceRecord(**data.model_dump())
    session.add(record)
    await session.commit()
    await session.refresh(record)
    return record
