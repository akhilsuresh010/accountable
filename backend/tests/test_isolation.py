"""R-RUN-7: tests use a database of their own."""

from app import db


def test_database_path_is_temporary_during_tests(tmp_db):
    assert db.db_path() == tmp_db
    assert db.db_path() != db.DEFAULT_DB
    assert "data" not in db.db_path().parts[-2:-1]


def test_engine_points_at_temporary_file(engine, tmp_db):
    assert engine.url.database == str(tmp_db)


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}
