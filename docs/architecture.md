# Архитектура

## Сервисы

```text
Browser
  │
  ▼
frontend (Nginx :3000)
  │ /api и /health
  ▼
backend (FastAPI :8000) ── asyncpg ──► db (PostgreSQL :5432)

bot (Telegram polling) ──► bot_data (SQLite volume)
```

Все контейнеры находятся в одной Compose-сети и обращаются друг к другу по именам сервисов (`backend`, `db`). Наружу публикуются только frontend и backend; PostgreSQL доступен только внутри сети.

## Жизненный цикл запуска

1. `db` проходит `pg_isready` healthcheck.
2. `backend` применяет Alembic-миграции и заполняет роли.
3. `backend` становится healthy после `/health/ready`.
4. `frontend` запускает Nginx, `bot` запускает polling.

## Конфигурация

Единственный источник локальных переменных — корневой `.env`. Шаблоны: `.env.example` и `.env.production.example`. Docker Compose передаёт значения через `environment`, а локальные файлы `.env` не попадают в Git.

## Границы ответственности

- backend — пользователи, группы, роли, JWT, PostgreSQL;
- bot — анонимные обращения, SQLite в volume `bot_data`;
- frontend — UI и reverse proxy `/api`;
- db — постоянные данные backend в volume `postgres_data`.
