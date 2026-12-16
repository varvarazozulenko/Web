from datetime import date
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

AttendanceStatus = Literal["present", "unexcused", "excused", "sick"]


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    student_id: UUID
    lesson_date: date
    subject: str
    teacher: str
    room: str
    time: str
    status: AttendanceStatus


class AttendanceCreate(BaseModel):
    student_id: UUID
    lesson_date: date
    subject: str = Field(min_length=1, max_length=200)
    teacher: str = Field(default="", max_length=200)
    room: str = Field(default="", max_length=100)
    time: str = Field(default="", pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    status: AttendanceStatus
