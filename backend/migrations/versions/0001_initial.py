"""create initial platform tables"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "0001_initial"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    role = sa.table("roles", sa.column("id", sa.String), sa.column("title", sa.String))
    op.create_table(
        "roles",
        sa.Column("id", sa.String(length=50), primary_key=True),
        sa.Column("title", sa.String(length=100), nullable=False, unique=True),
    )
    op.bulk_insert(role, [
        {"id": "student", "title": "Студент"},
        {"id": "teacher", "title": "Преподаватель"},
        {"id": "tutor", "title": "Наставник"},
        {"id": "admin", "title": "Администратор"},
    ])
    op.create_table(
        "groups",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(length=100), nullable=False, unique=True),
        sa.Column("course", sa.Integer(), nullable=False),
        sa.Column("specialty", sa.String(length=150), nullable=True),
    )
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("email", sa.String(length=255), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("full_name", sa.String(length=255), nullable=False),
        sa.Column("role_id", sa.String(length=50), sa.ForeignKey("roles.id"), nullable=False),
        sa.Column("group_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("groups.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
    op.drop_table("groups")
    op.drop_table("roles")
