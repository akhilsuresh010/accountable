"""Database migration idempotency, legacy schema upgrade, and .env loading tests."""

from __future__ import annotations

from sqlalchemy import create_engine, inspect, select, text

from app import db, migrations


def test_migrations_create_and_are_idempotent(tmp_db):
    engine = db.get_engine()
    first = migrations.migrate(engine)
    assert first == ["0001_initial_schema", "0002_attribution_columns"]

    second = migrations.migrate(engine)
    assert second == []

    inspector = inspect(engine)
    assert inspector.has_table("schema_migrations")
    for table in ("organizations", "contacts", "deals", "activities"):
        cols = {c["name"] for c in inspector.get_columns(table)}
        assert {"created_by_id", "created_by_name", "updated_by_id", "updated_by_name"} <= cols
    sc_cols = {c["name"] for c in inspector.get_columns("stage_changes")}
    assert {"changed_by_id", "changed_by_name"} <= sc_cols


def test_migrations_upgrade_pre_attribution_schema(tmp_path):
    legacy_path = tmp_path / "legacy.db"
    engine = create_engine(f"sqlite:///{legacy_path}")
    with engine.begin() as conn:
        conn.execute(
            text(
                "CREATE TABLE organizations ("
                "id INTEGER PRIMARY KEY, name TEXT NOT NULL, website TEXT, industry TEXT, notes TEXT, "
                "created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL)"
            )
        )
        conn.execute(
            text(
                "CREATE TABLE contacts ("
                "id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, phone TEXT, job_title TEXT, "
                "organization_id INTEGER, status TEXT NOT NULL, "
                "created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL)"
            )
        )
        conn.execute(
            text(
                "CREATE TABLE deals ("
                "id INTEGER PRIMARY KEY, name TEXT NOT NULL, organization_id INTEGER, main_contact_id INTEGER, "
                "stage TEXT NOT NULL, value_cents INTEGER NOT NULL, probability INTEGER NOT NULL, "
                "close_date DATE, position FLOAT NOT NULL, created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL)"
            )
        )
        conn.execute(
            text(
                "CREATE TABLE activities ("
                "id INTEGER PRIMARY KEY, type TEXT NOT NULL, description TEXT NOT NULL, occurred_at DATETIME NOT NULL, "
                "contact_id INTEGER, deal_id INTEGER, follow_up_date DATE, done BOOLEAN NOT NULL, "
                "created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL)"
            )
        )
        conn.execute(
            text(
                "CREATE TABLE stage_changes ("
                "id INTEGER PRIMARY KEY, deal_id INTEGER NOT NULL, from_stage TEXT NOT NULL, "
                "to_stage TEXT NOT NULL, changed_at DATETIME NOT NULL)"
            )
        )
        conn.execute(
            text(
                "INSERT INTO organizations (name, created_at, updated_at) "
                "VALUES ('Legacy Org', '2026-01-01 00:00:00', '2026-01-01 00:00:00')"
            )
        )

    applied = migrations.migrate(engine)
    assert applied == ["0001_initial_schema", "0002_attribution_columns"]
    assert migrations.migrate(engine) == []

    with engine.connect() as conn:
        row = conn.execute(select(db.organizations)).mappings().one()
        assert row["name"] == "Legacy Org"
        assert row["created_by_name"] == "Sample data"
        assert row["updated_by_name"] == "Sample data"
    engine.dispose()


def test_load_env_respects_existing_vars(tmp_path, monkeypatch):
    env_file = tmp_path / ".env"
    env_file.write_text(
        "# comment\nSAMPLE_ENV_A=\"hello world\"\nSAMPLE_ENV_B='single'\nSAMPLE_ENV_EXISTING=from-file\n",
        encoding="utf-8",
    )
    monkeypatch.delenv("SAMPLE_ENV_A", raising=False)
    monkeypatch.delenv("SAMPLE_ENV_B", raising=False)
    monkeypatch.setenv("SAMPLE_ENV_EXISTING", "already-set")

    db.load_env(env_file)
    assert db.os.environ["SAMPLE_ENV_A"] == "hello world"
    assert db.os.environ["SAMPLE_ENV_B"] == "single"
    assert db.os.environ["SAMPLE_ENV_EXISTING"] == "already-set"
