"""Database engine and table definitions (spec 2.3).

Uses Postgres via `DATABASE_URL` when set (with `.env` loaded on startup),
otherwise a local SQLite database at `ACCOUNTABLE_DB` or `data/accountable.db`.
Foreign keys are switched on for every SQLite connection.
"""

from __future__ import annotations

import os
from pathlib import Path

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    create_engine,
    event,
    false,
)
from sqlalchemy.engine import Engine

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DB = REPO_ROOT / "data" / "accountable.db"

STAGE_KEYS = ("new", "qualified", "proposal", "negotiation", "won", "lost")
STATUS_KEYS = ("lead", "qualified", "customer")
ACTIVITY_TYPES = ("note", "call", "email")


def load_env(env_path: Path | None = None) -> None:
    """Load key=value pairs from `.env` without overriding existing environment variables."""
    path = env_path or (REPO_ROOT / ".env")
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
            value = value[1:-1]
        if key:
            os.environ.setdefault(key, value)


def _should_load_dotenv() -> bool:
    return not os.environ.get("ACCOUNTABLE_DB") and os.environ.get("ACCOUNTABLE_TEST_MODE") != "1"


if _should_load_dotenv():
    load_env()


def _in(column: str, values: tuple[str, ...]) -> str:
    return f"{column} IN ({', '.join(repr(v) for v in values)})"


metadata = MetaData()

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
    Column("created_by_id", String),
    Column("created_by_name", String, nullable=False, server_default="Sample data"),
    Column("updated_by_id", String),
    Column("updated_by_name", String, nullable=False, server_default="Sample data"),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL"), index=True),
    Column("status", String, nullable=False, server_default="lead"),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
    Column("created_by_id", String),
    Column("created_by_name", String, nullable=False, server_default="Sample data"),
    Column("updated_by_id", String),
    Column("updated_by_name", String, nullable=False, server_default="Sample data"),
    CheckConstraint(_in("status", STATUS_KEYS), name="ck_contacts_status"),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL"), index=True),
    Column("main_contact_id", Integer, ForeignKey("contacts.id", ondelete="SET NULL"), index=True),
    Column("stage", String, nullable=False, index=True),
    Column("value_cents", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Float, nullable=False),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
    Column("created_by_id", String),
    Column("created_by_name", String, nullable=False, server_default="Sample data"),
    Column("updated_by_id", String),
    Column("updated_by_name", String, nullable=False, server_default="Sample data"),
    CheckConstraint(_in("stage", STAGE_KEYS), name="ck_deals_stage"),
    CheckConstraint("value_cents >= 0", name="ck_deals_value"),
    CheckConstraint("probability BETWEEN 0 AND 100", name="ck_deals_probability"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    Column("description", Text, nullable=False),
    Column("occurred_at", DateTime, nullable=False),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="CASCADE"), index=True),
    Column("deal_id", Integer, ForeignKey("deals.id", ondelete="CASCADE"), index=True),
    Column("follow_up_date", Date, index=True),
    Column("done", Boolean, nullable=False, server_default=false()),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
    Column("created_by_id", String),
    Column("created_by_name", String, nullable=False, server_default="Sample data"),
    Column("updated_by_id", String),
    Column("updated_by_name", String, nullable=False, server_default="Sample data"),
    CheckConstraint(_in("type", ACTIVITY_TYPES), name="ck_activities_type"),
    CheckConstraint("(contact_id IS NULL) <> (deal_id IS NULL)", name="ck_activities_one_parent"),
)

stage_changes = Table(
    "stage_changes",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("deal_id", Integer, ForeignKey("deals.id", ondelete="CASCADE"), nullable=False, index=True),
    Column("from_stage", String, nullable=False),
    Column("to_stage", String, nullable=False),
    Column("changed_at", DateTime, nullable=False),
    Column("changed_by_id", String),
    Column("changed_by_name", String, nullable=False, server_default="Sample data"),
    CheckConstraint(_in("from_stage", STAGE_KEYS), name="ck_sc_from"),
    CheckConstraint(_in("to_stage", STAGE_KEYS), name="ck_sc_to"),
)

Index("ix_deals_stage_position", deals.c.stage, deals.c.position)


def db_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_DB)


def _normalize_database_url(url: str) -> str:
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url.removeprefix("postgres://")
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url.removeprefix("postgresql://")
    return url


def database_url() -> str:
    """Return the active SQLAlchemy URL (explicit ACCOUNTABLE_DB wins for tests)."""
    if os.environ.get("ACCOUNTABLE_DB"):
        return f"sqlite:///{db_path()}"
    env_url = (os.environ.get("DATABASE_URL") or "").strip()
    if env_url:
        return _normalize_database_url(env_url)
    return f"sqlite:///{db_path()}"


_engine: Engine | None = None
_engine_target: str | None = None


def _attach_sqlite_foreign_keys(engine: Engine) -> None:
    @event.listens_for(engine, "connect")
    def _foreign_keys_on(dbapi_connection, _record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def get_engine() -> Engine:
    """The engine for the current database target, created on first use."""
    global _engine, _engine_target
    target = database_url()
    if _engine is None or _engine_target != target:
        if _engine is not None:
            _engine.dispose()
        if target.startswith("sqlite:///"):
            db_path().parent.mkdir(parents=True, exist_ok=True)
            engine = create_engine(target, connect_args={"check_same_thread": False})
            _attach_sqlite_foreign_keys(engine)
        else:
            engine = create_engine(target, pool_pre_ping=True)
        _engine = engine
        _engine_target = target
    return _engine


def dispose_engine() -> None:
    global _engine, _engine_target
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _engine_target = None


def create_tables(engine: Engine | None = None) -> None:
    metadata.create_all(engine or get_engine())


def drop_tables(engine: Engine | None = None) -> None:
    metadata.drop_all(engine or get_engine())
