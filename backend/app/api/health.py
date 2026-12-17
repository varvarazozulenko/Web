from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.database.connection import get_db
from app.schemas.common import HealthResponse


router = APIRouter(tags=["System"])


@router.get("/health/live", response_model=HealthResponse)
async def liveness() -> HealthResponse:
    return HealthResponse(status="ok", service="backend", version="1.0.0")


@router.get("/health/ready", response_model=HealthResponse)
async def readiness(session: Annotated[AsyncSession, Depends(get_db)]) -> HealthResponse:
    await session.execute(text("SELECT 1"))
    return HealthResponse(status="ok", service="backend", version="1.0.0")

