"""Idempotent forward schema migrations for SQLite and Postgres."""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import Column, DateTime, MetaData, String, Table, inspect, select, text
from sqlalchemy.engine import Engine

from . import db

migration_metadata = MetaData()

schema_migrations = Table(
    "schema_migrations",
    migration_metadata,
    Column("version", String, primary_key=True),
    Column("applied_at", DateTime, nullable=False),
)

_ATTRIBUTION_ALTERS: dict[str, list[tuple[str, str]]] = {
    "organizations": [
        ("created_by_id", "TEXT"),
        ("created_by_name", "TEXT NOT NULL DEFAULT 'Sample data'"),
        ("updated_by_id", "TEXT"),
        ("updated_by_name", "TEXT NOT NULL DEFAULT 'Sample data'"),
    ],
    "contacts": [
        ("created_by_id", "TEXT"),
        ("created_by_name", "TEXT NOT NULL DEFAULT 'Sample data'"),
        ("updated_by_id", "TEXT"),
        ("updated_by_name", "TEXT NOT NULL DEFAULT 'Sample data'"),
    ],
    "deals": [
        ("created_by_id", "TEXT"),
        ("created_by_name", "TEXT NOT NULL DEFAULT 'Sample data'"),
        ("updated_by_id", "TEXT"),
        ("updated_by_name", "TEXT NOT NULL DEFAULT 'Sample data'"),
    ],
    "activities": [
        ("created_by_id", "TEXT"),
        ("created_by_name", "TEXT NOT NULL DEFAULT 'Sample data'"),
        ("updated_by_id", "TEXT"),
        ("updated_by_name", "TEXT NOT NULL DEFAULT 'Sample data'"),
    ],
    "stage_changes": [
        ("changed_by_id", "TEXT"),
        ("changed_by_name", "TEXT NOT NULL DEFAULT 'Sample data'"),
    ],
}


def _apply_initial_schema(engine: Engine) -> None:
    db.create_tables(engine)


def _apply_attribution_columns(engine: Engine) -> None:
    inspector = inspect(engine)
    with engine.begin() as conn:
        for table_name, columns in _ATTRIBUTION_ALTERS.items():
            if not inspector.has_table(table_name):
                continue
            existing = {col["name"] for col in inspector.get_columns(table_name)}
            for col_name, col_def in columns:
                if col_name not in existing:
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_def}"))


_MIGRATIONS = [
    ("0001_initial_schema", _apply_initial_schema),
    ("0002_attribution_columns", _apply_attribution_columns),
]


def migrate(engine: Engine | None = None) -> list[str]:
    """Run any pending migrations and return newly applied version IDs."""
    target = engine or db.get_engine()
    migration_metadata.create_all(target)
    with target.connect() as conn:
        applied = set(conn.execute(select(schema_migrations.c.version)).scalars())

    newly_applied: list[str] = []
    for version, step in _MIGRATIONS:
        if version in applied:
            continue
        step(target)
        with target.begin() as conn:
            conn.execute(
                schema_migrations.insert().values(
                    version=version,
                    applied_at=datetime.now(UTC).replace(tzinfo=None),
                )
            )
        newly_applied.append(version)
    return newly_applied
