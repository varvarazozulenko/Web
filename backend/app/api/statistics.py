from datetime import date, timedelta
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user
from app.database.connection import get_db
from app.models.attendance import AttendanceRecord
from app.models.group import Group
from app.models.student import Student
from app.models.user import User

router = APIRouter(prefix="/statistics", tags=["Statistics"])
Session = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


@router.get("/attendance")
async def attendance_statistics(
    session: Session,
    current_user: CurrentUser,
    group_id: UUID | None = None,
    student_id: UUID | None = None,
    date_from: date | None = Query(default=None, alias="from"),
    date_to: date | None = Query(default=None, alias="to"),
):
    students_query = select(Student).order_by(Student.full_name)
    if group_id:
        students_query = students_query.where(Student.group_id == group_id)
    if student_id:
        students_query = students_query.where(Student.id == student_id)
    students = (await session.execute(students_query)).scalars().all()
    groups_query = select(Group).order_by(Group.name)
    if group_id:
        groups_query = groups_query.where(Group.id == group_id)
    groups = (await session.execute(groups_query)).scalars().all()
    group_students = (await session.execute(
        select(Student).where(
            Student.group_id.in_([group.id for group in groups])
        )
    )).scalars().all() if groups else []

    records_query = select(AttendanceRecord).join(Student)
    if group_id:
        records_query = records_query.where(Student.group_id == group_id)
    if student_id:
        records_query = records_query.where(AttendanceRecord.student_id == student_id)
    if date_from:
        records_query = records_query.where(AttendanceRecord.lesson_date >= date_from)
    if date_to:
        records_query = records_query.where(AttendanceRecord.lesson_date <= date_to)
    records = (await session.execute(records_query)).scalars().all()
    previous_from = None
    previous_to = None
    comparison = {"attended": 0, "missed": 0}
    if date_from and date_to and date_from <= date_to:
        span = (date_to - date_from).days + 1
        previous_to = date_from - timedelta(days=1)
        previous_from = previous_to - timedelta(days=span - 1)
        previous_query = select(AttendanceRecord).join(Student)
        if group_id:
            previous_query = previous_query.where(Student.group_id == group_id)
        if student_id:
            previous_query = previous_query.where(AttendanceRecord.student_id == student_id)
        previous_query = previous_query.where(AttendanceRecord.lesson_date >= previous_from, AttendanceRecord.lesson_date <= previous_to)
        previous_records = (await session.execute(previous_query)).scalars().all()
        comparison = {
            "attended": sum(record.status == "present" for record in previous_records),
            "missed": sum(record.status != "present" for record in previous_records),
        }

    by_student = []
    for student in students:
        own = [r for r in records if r.student_id == student.id]
        if not own:
            continue
        missed = sum(r.status != "present" for r in own)
        excused = sum(r.status == "excused" for r in own)
        sick = sum(r.status == "sick" for r in own)
        by_student.append({
            "id": str(student.id), "full_name": student.full_name, "group_id": str(student.group_id),
            "total_lessons": len(own), "missed": missed, "excused": excused,
            "unexcused": sum(r.status == "unexcused" for r in own), "sick": sick,
            "attendance_rate": round((len(own) - missed) / len(own) * 100) if own else None,
        })

    weekly: dict[date, dict[str, int]] = {}
    weekdays: dict[int, dict[str, int]] = {}
    slots: dict[str, dict[str, int]] = {}
    for record in records:
        week = record.lesson_date - timedelta(days=record.lesson_date.weekday())
        bucket = weekly.setdefault(week, {"attended": 0, "missed": 0})
        bucket["attended" if record.status == "present" else "missed"] += 1
        day = weekdays.setdefault(record.lesson_date.weekday(), {"attended": 0, "missed": 0})
        day["attended" if record.status == "present" else "missed"] += 1
        slot = slots.setdefault(record.time or "—", {"attended": 0, "missed": 0})
        slot["attended" if record.status == "present" else "missed"] += 1

    by_group = []
    for group in groups:
        member_ids = {s.id for s in group_students if s.group_id == group.id}
        group_records_query = select(AttendanceRecord).join(Student).where(Student.group_id == group.id)
        if date_from:
            group_records_query = group_records_query.where(AttendanceRecord.lesson_date >= date_from)
        if date_to:
            group_records_query = group_records_query.where(AttendanceRecord.lesson_date <= date_to)
        own = (await session.execute(group_records_query)).scalars().all()
        missed = sum(r.status != "present" for r in own)
        by_group.append({
            "id": str(group.id), "name": group.name, "students": len(member_ids), "missed": missed,
            "total_lessons": len(own),
            "rate": round((len(own) - missed) / len(own) * 100) if own else None,
        })
    return {
        "students": by_student,
        "weekly": [{"week": d.isoformat(), **v} for d, v in sorted(weekly.items())],
        "by_group": by_group,
        "weekdays": [{"day": d, **v} for d, v in sorted(weekdays.items())],
        "slots": [{"time": t, **v} for t, v in sorted(slots.items())],
        "comparison": {"from": previous_from.isoformat() if previous_from else None, "to": previous_to.isoformat() if previous_to else None, **comparison},
    }
