from typing import Any

from pydantic import BaseModel, Field


class ErrorItem(BaseModel):
    code: str
    message: str
    field: str | None = None
    details: Any | None = None


class ErrorResponse(BaseModel):
    error: ErrorItem
    request_id: str | None = None


class HealthResponse(BaseModel):
    status: str = Field(pattern="^(ok|degraded)$")
    service: str
    version: str

