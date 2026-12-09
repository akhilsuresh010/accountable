"""Every test gets its own temporary database and a fixed "today" (2026-12-01).

ACCOUNTABLE_DB and ACCOUNTABLE_TEST_MODE are set before the app is imported, so
tests never open data/ or touch Supabase (R-RUN-7, R-AUTH-8).
"""

import os
import tempfile
from datetime import date
from pathlib import Path

os.environ["ACCOUNTABLE_DB"] = str(Path(tempfile.mkdtemp(prefix="accountable-")) / "import.db")
os.environ["ACCOUNTABLE_TODAY"] = "2026-12-01"
os.environ["ACCOUNTABLE_TEST_MODE"] = "1"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import auth, db  # noqa: E402
from app.main import app  # noqa: E402

TODAY = date(2026, 12, 1)


@pytest.fixture(autouse=True)
def tmp_db(tmp_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "test.db"))
    monkeypatch.setenv("ACCOUNTABLE_TODAY", TODAY.isoformat())
    monkeypatch.setenv("ACCOUNTABLE_TEST_MODE", "1")
    auth.clear_jwks_cache()
    db.dispose_engine()
    yield tmp_path / "test.db"
    db.dispose_engine()


@pytest.fixture
def engine(tmp_db):
    """An empty database with the tables created (so the app won't seed it)."""
    db.create_tables()
    return db.get_engine()


def auth_headers(
    user_id: str = "test-user-1",
    email: str = "alex@example.com",
    full_name: str | None = "Alex Rivera",
) -> dict[str, str]:
    token = auth.issue_test_token(user_id=user_id, email=email, full_name=full_name)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def client(engine):
    with TestClient(app, headers=auth_headers()) as c:
        yield c


@pytest.fixture
def anon_client(engine):
    with TestClient(app) as c:
        yield c
