"""Every test gets its own temporary database and a fixed "today" (2026-12-01).

ACCOUNTABLE_DB is set before the app is imported, so no test can ever open
the real database in data/ (R-RUN-7).
"""

import os
import tempfile
from datetime import date
from pathlib import Path

os.environ["ACCOUNTABLE_DB"] = str(Path(tempfile.mkdtemp(prefix="accountable-")) / "import.db")
os.environ["ACCOUNTABLE_TODAY"] = "2026-12-01"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import db  # noqa: E402
from app.main import app  # noqa: E402

TODAY = date(2026, 12, 1)


@pytest.fixture(autouse=True)
def tmp_db(tmp_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "test.db"))
    monkeypatch.setenv("ACCOUNTABLE_TODAY", TODAY.isoformat())
    db.dispose_engine()
    yield tmp_path / "test.db"
    db.dispose_engine()


@pytest.fixture
def engine(tmp_db):
    """An empty database with the tables created (so the app won't seed it)."""
    db.create_tables()
    return db.get_engine()


@pytest.fixture
def client(engine):
    with TestClient(app) as c:
        yield c
