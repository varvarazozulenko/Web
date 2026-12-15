"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BASE_DIR.parent

# Keep compatibility with the current local file while also supporting a
# project-level .env for future services. The project-level file is loaded
# first so it takes priority over the legacy service-level file. Values
# already present in the process environment always win.
load_dotenv(PROJECT_DIR / ".env", override=False)
load_dotenv(BASE_DIR / ".env", override=False)


def _required(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value or value.startswith("replace_with_"):
        raise ValueError(f"Не указана обязательная переменная окружения {name}")
    return value


def _admin_id() -> int:
    raw_value = _required("ADMIN_ID")
    try:
        value = int(raw_value)
    except ValueError as exc:
        raise ValueError("ADMIN_ID должен содержать только цифры") from exc
    if value <= 0:
        raise ValueError("ADMIN_ID должен быть положительным числом")
    return value


def _log_level() -> str:
    value = os.getenv("LOG_LEVEL", "INFO").strip().upper()
    allowed = {"CRITICAL", "ERROR", "WARNING", "INFO", "DEBUG"}
    if value not in allowed:
        raise ValueError(f"LOG_LEVEL должен быть одним из: {', '.join(sorted(allowed))}")
    return value


@dataclass(frozen=True)
class Settings:
    bot_token: str
    admin_id: int
    db_file: str
    app_env: str
    log_level: str
    backend_url: str


settings = Settings(
    bot_token=_required("BOT_TOKEN"),
    admin_id=_admin_id(),
    db_file=os.getenv("DB_FILE", str(BASE_DIR / "bot_data.db")).strip(),
    app_env=os.getenv("APP_ENV", "development").strip().lower(),
    log_level=_log_level(),
    backend_url=os.getenv("BACKEND_URL", "http://backend:8000").strip(),
)

if not settings.db_file:
    raise ValueError("DB_FILE не должен быть пустым")
