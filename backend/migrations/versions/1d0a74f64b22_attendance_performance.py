"""Add attendance and performance records.

Revision ID: 1d0a74f64b22
Revises: 4b20ecd87834
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "1d0a74f64b22"
down_revision: Union[str, Sequence[str], None] = "4b20ecd87834"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    uuid_type = sa.Uuid().with_variant(postgresql.UUID(as_uuid=True), "postgresql")
    op.create_table(
        "attendance_records",
        sa.Column("id", uuid_type, primary_key=True),
        sa.Column("student_id", uuid_type, sa.ForeignKey("students.id", ondelete="CASCADE"), nullable=False),
        sa.Column("lesson_date", sa.Date(), nullable=False),
        sa.Column("subject", sa.String(200), nullable=False),
        sa.Column("teacher", sa.String(200), nullable=False, server_default=""),
        sa.Column("room", sa.String(100), nullable=False, server_default=""),
        sa.Column("time", sa.String(5), nullable=False, server_default=""),
        sa.Column("status", sa.String(20), nullable=False),
    )
    op.create_index("ix_attendance_records_student_id", "attendance_records", ["student_id"])
    op.create_index("ix_attendance_records_lesson_date", "attendance_records", ["lesson_date"])
    op.create_table(
        "performance_records",
        sa.Column("id", uuid_type, primary_key=True),
        sa.Column("student_id", uuid_type, sa.ForeignKey("students.id", ondelete="CASCADE"), nullable=False),
        sa.Column("subject", sa.String(200), nullable=False),
        sa.Column("checkpoint_type", sa.String(100), nullable=False),
        sa.Column("deadline", sa.Date(), nullable=False),
        sa.Column("score", sa.Integer(), nullable=True),
        sa.Column("max_score", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
    )
    op.create_index("ix_performance_records_student_id", "performance_records", ["student_id"])
    op.create_index("ix_performance_records_deadline", "performance_records", ["deadline"])
    op.create_index("ix_performance_records_status", "performance_records", ["status"])


def downgrade() -> None:
    op.drop_table("performance_records")
    op.drop_table("attendance_records")
