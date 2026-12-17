from datetime import date
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

PerformanceStatus = Literal["submitted", "pending", "overdue"]


class PerformanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    student_id: UUID
    subject: str
    checkpoint_type: str
    deadline: date
    score: int | None
    max_score: int
    status: PerformanceStatus


class PerformanceCreate(BaseModel):
    student_id: UUID
    subject: str = Field(min_length=1, max_length=200)
    checkpoint_type: str = Field(min_length=1, max_length=100)
    deadline: date
    score: int | None = Field(default=None, ge=0)
    max_score: int = Field(gt=0)
    status: PerformanceStatus

    @model_validator(mode="after")
    def score_is_within_maximum(self):
        if self.score is not None and self.score > self.max_score:
            raise ValueError("score must not exceed max_score")
        return self
