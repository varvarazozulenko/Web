"""separate students

Revision ID: 4b20ecd87834
Revises: 0001_initial
Create Date: 2026-12-16 13:17:38.044780

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "4b20ecd87834"
down_revision: Union[str, Sequence[str], None] = "0001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Separate students from application users."""

    # Проверяем, что у старых пользователей-студентов указана группа.
    # Новая модель Student требует обязательный group_id.
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1
                FROM users
                WHERE role_id = 'student'
                  AND group_id IS NULL
            ) THEN
                RAISE EXCEPTION
                    'Cannot migrate students: some student users have no group_id';
            END IF;
        END $$;
        """
    )

    # Создаём отдельную таблицу студентов.
    op.create_table(
        "students",
        sa.Column("id", sa.Uuid(), primary_key=True, nullable=False),
        sa.Column("full_name", sa.String(length=255), nullable=False),
        sa.Column(
            "group_id",
            sa.Uuid(),
            sa.ForeignKey("groups.id"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )

    # Переносим существующие записи студентов.
    # Сохраняем их ID, ФИО, группу и дату создания.
    op.execute(
        """
        INSERT INTO students (id, full_name, group_id, created_at)
        SELECT id, full_name, group_id, created_at
        FROM users
        WHERE role_id = 'student';
        """
    )

    # Удаляем старые аккаунты студентов.
    # Студенты больше не являются пользователями приложения.
    op.execute(
        "DELETE FROM users WHERE role_id = 'student';"
    )

    # Удаляем больше не используемую роль студента.
    op.execute(
        "DELETE FROM roles WHERE id = 'student';"
    )

    # Удаляем связь пользователей с учебными группами.
    op.drop_column("users", "group_id")


def downgrade() -> None:
    """Restore the previous schema when no student records exist."""

    # Нельзя автоматически превратить студентов обратно
    # в пользователей: у Student нет email и password_hash.
    connection = op.get_bind()

    students_count = connection.execute(
        sa.text("SELECT COUNT(*) FROM students")
    ).scalar_one()

    if students_count > 0:
        raise RuntimeError(
            "Cannot downgrade: students exist and cannot be "
            "restored as users without email and password."
        )

    # Возвращаем роль студента.
    op.execute(
        """
        INSERT INTO roles (id, title)
        VALUES ('student', 'Студент');
        """
    )

    # Возвращаем поле group_id пользователям.
    op.add_column(
        "users",
        sa.Column("group_id", sa.Uuid(), nullable=True),
    )

    op.create_foreign_key(
        "users_group_id_fkey",
        "users",
        "groups",
        ["group_id"],
        ["id"],
    )

    # Удаляем пустую таблицу студентов.
    op.drop_table("students")
