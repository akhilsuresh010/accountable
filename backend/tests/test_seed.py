"""Sample data (R-SEED-1 to R-SEED-7), the seed command (R-RUN-4) and seeding on first start (R-RUN-3)."""

import os
import subprocess
import sys
from collections import defaultdict
from datetime import date
from urllib.parse import urlparse

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app import db, rules
from app.main import app
from app.seed import seed

from . import factory as f

TODAY = date(2026, 12, 1)


@pytest.fixture
def seeded(tmp_db):
    seed()
    return db.get_engine()


def rows(engine, table):
    with engine.connect() as conn:
        return [r._asdict() for r in conn.execute(select(table).order_by(table.c.id))]


def months_back(d: date) -> int:
    return (TODAY.year - d.year) * 12 + TODAY.month - d.month


def test_record_counts_and_coverage(seeded):  # R-SEED-1
    orgs = rows(seeded, db.organizations)
    contacts = rows(seeded, db.contacts)
    deals = rows(seeded, db.deals)
    acts = rows(seeded, db.activities)
    assert 10 <= len(orgs) <= 14
    assert len({o["industry"] for o in orgs}) >= 6
    assert 35 <= len(contacts) <= 45
    assert {c["status"] for c in contacts} == {"lead", "qualified", "customer"}
    assert 30 <= len(deals) <= 40
    assert {d["stage"] for d in deals} == set(rules.STAGE_KEYS)
    assert 100 <= len(acts) <= 140


def test_won_and_lost_over_twelve_months(seeded):  # R-SEED-2
    deals = rows(seeded, db.deals)
    won_months = {months_back(d["close_date"]) for d in deals if d["stage"] == "won"}
    lost_months = {months_back(d["close_date"]) for d in deals if d["stage"] == "lost"}
    assert won_months <= set(range(12)) and len(won_months) >= 9
    assert lost_months <= set(range(12)) and len(lost_months) >= 3
    assert 0 in won_months  # something won this month


def test_upcoming_and_late_open_deals(seeded):  # R-SEED-3
    open_deals = [d for d in rows(seeded, db.deals) if rules.is_open(d["stage"])]
    late = [d for d in open_deals if rules.is_late(d["stage"], d["close_date"], TODAY)]
    future = [d for d in open_deals if d["close_date"] and d["close_date"] > TODAY]
    assert len(late) >= 4
    assert len(future) >= 10
    assert len({(d["close_date"].year, d["close_date"].month) for d in future}) >= 3


def test_stage_changes_fit_each_deal(seeded):  # R-SEED-4
    changes = defaultdict(list)
    for sc in rows(seeded, db.stage_changes):
        changes[sc["deal_id"]].append(sc)
    for d in rows(seeded, db.deals):
        history = sorted(changes[d["id"]], key=lambda sc: (sc["changed_at"], sc["id"]))
        stage = "new"
        for sc in history:
            assert sc["from_stage"] == stage, d["name"]
            assert sc["from_stage"] != sc["to_stage"]
            assert d["created_at"] <= sc["changed_at"] <= rules.now().replace(hour=23, minute=59)
            stage = sc["to_stage"]
        assert stage == d["stage"], d["name"]
        if d["stage"] in ("won", "lost"):
            assert history[-1]["changed_at"].date() == d["close_date"]
            assert d["close_date"] <= TODAY


def test_follow_ups_in_every_state(seeded):  # R-SEED-5
    acts = rows(seeded, db.activities)
    states = [rules.task_status(a["follow_up_date"], a["done"], TODAY) for a in acts]
    assert states.count("overdue") >= 3
    assert states.count("today") >= 2
    assert states.count("upcoming") >= 3
    assert sum(1 for a in acts if a["follow_up_date"] and a["done"]) >= 3
    for a in acts:
        assert a["occurred_at"].date() <= TODAY


def test_seed_is_deterministic(tmp_path, monkeypatch):  # R-SEED-6
    dumps = []
    for name in ("one.db", "two.db"):
        monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / name))
        db.dispose_engine()
        seed()
        dumps.append({t.name: rows(db.get_engine(), t) for t in db.metadata.sorted_tables})
    assert dumps[0] == dumps[1]


def test_dates_are_relative_to_today(tmp_db, monkeypatch):  # R-SEED-6
    monkeypatch.setenv("ACCOUNTABLE_TODAY", "2027-06-15")
    seed()
    deals = rows(db.get_engine(), db.deals)
    assert any(d["stage"] == "won" and d["close_date"] == date(2027, 6, 15) for d in deals)


def test_only_example_domains(seeded):  # R-SEED-7
    for c in rows(seeded, db.contacts):
        if c["email"]:
            assert c["email"].split("@")[1].endswith("example.com"), c["email"]
    for o in rows(seeded, db.organizations):
        if o["website"]:
            assert urlparse(o["website"]).hostname.endswith("example.com"), o["website"]


def test_positions_are_unique_within_each_column(seeded):  # R-PIPE-4
    by_stage = defaultdict(list)
    for d in rows(seeded, db.deals):
        by_stage[d["stage"]].append(d["position"])
    for values in by_stage.values():
        assert len(values) == len(set(values))


def test_seed_replaces_all_data(engine):  # R-RUN-4
    with engine.begin() as conn:
        f.org(conn, name="Mine, not sample data")
    seed()
    names = [o["name"] for o in rows(db.get_engine(), db.organizations)]
    assert "Mine, not sample data" not in names
    assert len(names) >= 10


def test_seed_command(tmp_db):  # R-RUN-4
    env = {**os.environ, "ACCOUNTABLE_DB": str(tmp_db)}
    result = subprocess.run([sys.executable, "-m", "app.seed"], env=env, capture_output=True, text=True, timeout=60)
    assert result.returncode == 0, result.stderr
    assert "sample data" in result.stdout.lower()
    with db.get_engine().connect() as conn:
        assert conn.execute(select(func.count()).select_from(db.deals)).scalar_one() >= 30


def test_new_database_is_seeded_on_start(tmp_db):  # R-RUN-3
    assert not tmp_db.exists()
    with TestClient(app):
        pass
    with db.get_engine().connect() as conn:
        assert conn.execute(select(func.count()).select_from(db.organizations)).scalar_one() >= 10


def test_existing_database_is_not_reseeded(engine):  # R-RUN-3, R-RUN-5
    with engine.begin() as conn:
        f.org(conn, name="Only me")
    with TestClient(app):
        pass
    assert [o["name"] for o in rows(db.get_engine(), db.organizations)] == ["Only me"]


def test_seeded_records_carry_sample_data_attribution(seeded):  # R-AUTH-7, R-SEED-7
    for table in (db.organizations, db.contacts, db.deals, db.activities):
        table_rows = rows(seeded, table)
        assert table_rows
        for row in table_rows:
            assert row["created_by_id"] is None
            assert row["created_by_name"] == "Sample data"
            assert row["updated_by_id"] is None
            assert row["updated_by_name"] == "Sample data"

    for sc in rows(seeded, db.stage_changes):
        assert sc["changed_by_id"] is None
        assert sc["changed_by_name"] == "Sample data"
