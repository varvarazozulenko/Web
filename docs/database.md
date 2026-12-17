# База данных

Backend использует PostgreSQL через SQLAlchemy Async и `asyncpg`. Схема управляется Alembic, первая миграция находится в `backend/migrations/versions/0001_initial.py`.

## Основные таблицы

- `roles` — справочник ролей `student`, `teacher`, `tutor`, `admin`;
- `groups` — учебные группы;
- `users` — пользователи с внешними ключами на роль и необязательную группу.

При старте backend выполняется `alembic upgrade head`, после чего идемпотентно добавляются роли. Изменения схемы делаются только через новые миграции, а не через `create_all` в приложении.

Данные PostgreSQL хранятся в Docker volume `postgres_data`. SQLite бота хранится отдельно в `bot_data` и не является источником данных backend.
