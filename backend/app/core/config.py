from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_DIR = BACKEND_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(
            BACKEND_DIR / ".env",
            PROJECT_DIR / ".env",
        ),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_env: str = "development"
    log_level: str = "INFO"

    database_url: str | None = None

    secret_key: str = "dev-only-change-this-secret-key-please-change"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    cors_origins: str = "http://localhost:3000"
    backend_url: str = "http://backend:8000"

    @property
    def cors_origin_list(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    def validate_for_runtime(self) -> None:
        if (
            self.app_env.lower() == "production"
            and self.secret_key.startswith("dev-only")
        ):
            raise ValueError("SECRET_KEY must be changed in production")

        if self.access_token_expire_minutes <= 0:
            raise ValueError(
                "ACCESS_TOKEN_EXPIRE_MINUTES must be positive"
            )

@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
settings.validate_for_runtime()
