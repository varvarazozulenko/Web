from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.api.auth import router as auth_router
from app.api.users import router as users_router
from app.api.groups import router as groups_router
from app.api.students import router as students_router
from app.api.health import router as health_router
from app.core.config import settings
from app.core.errors import install_error_handlers


app = FastAPI(
    title="PracticePlatform API",
    version="1.0.0",
    description="Unified API for the educational platform.",
    docs_url="/docs",
    redoc_url="/redoc",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def request_id_middleware(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID") or str(uuid4())
    request.state.request_id = request_id

    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id

    return response


install_error_handlers(app)


app.include_router(
    auth_router,
    prefix="/api/v1",
)

app.include_router(
    users_router,
    prefix="/api/v1",
)

app.include_router(
    groups_router,
    prefix="/api/v1",
)

app.include_router(
    students_router,
    prefix="/api/v1",
)

app.include_router(health_router)


@app.get("/", tags=["System"])
async def root():
    return {
        "service": "backend",
        "version": app.version,
        "docs": "/docs",
        "health": "/health/live",
    }