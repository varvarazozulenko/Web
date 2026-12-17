from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

class GroupCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    course: int = Field(ge=1)
    specialty: str | None = Field(default=None, max_length=150)

class GroupResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    course: int
    specialty: str | None

class GroupStudentsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    full_name: str
    group_id: UUID
