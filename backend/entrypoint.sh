#!/usr/bin/env sh
set -eu

echo "Applying database migrations..."
alembic upgrade head

echo "Seeding reference data..."
python -m app.database.seed

exec "$@"
