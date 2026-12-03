"""Dashboard figures on a small hand-built dataset (R-DASH-1 to R-DASH-6). Today is 1 Dec 2026."""

from datetime import date, datetime

import pytest

from . import factory as f

d = date.fromisoformat


@pytest.fixture
def dash(client, engine):
    with engine.begin() as conn:
        c = f.contact(conn, name="Ann")
        f.deal(conn, name="D1", stage="new", value_cents=100_000, close_date=d("2026-12-20"))
        f.deal(conn, name="D2", stage="proposal", value_cents=200_000, close_date=d("2026-11-20"))
        f.deal(conn, name="D3", stage="negotiation", value_cents=400_000, probability=80)
        w1 = f.deal(conn, name="W1", stage="won", value_cents=300_000, close_date=d("2026-12-01"))
        f.stage_change(conn, w1, "new", "qualified", datetime(2026, 11, 10, 9))
        f.stage_change(conn, w1, "qualified", "proposal", datetime(2026, 11, 20, 9))
        f.stage_change(conn, w1, "proposal", "won", datetime(2026, 12, 1, 8))
        w2 = f.deal(conn, name="W2", stage="won", value_cents=500_000, close_date=d("2026-11-15"))
        f.stage_change(conn, w2, "new", "negotiation", datetime(2026, 11, 1, 9))
        f.stage_change(conn, w2, "negotiation", "won", datetime(2026, 11, 15, 9))
        f.deal(conn, name="W3", stage="won", value_cents=700_000, close_date=d("2025-12-10"))  # 13 months ago
        f.deal(conn, name="W4", stage="won", value_cents=50_000, close_date=d("2026-01-31"))
        l1 = f.deal(conn, name="L1", stage="lost", value_cents=900_000, close_date=d("2026-10-01"))
        f.stage_change(conn, l1, "new", "qualified", datetime(2026, 9, 1, 9))
        f.stage_change(conn, l1, "qualified", "proposal", datetime(2026, 9, 10, 9))
        f.stage_change(conn, l1, "proposal", "lost", datetime(2026, 10, 1, 9))
        f.deal(conn, name="L2", stage="lost", value_cents=800_000, close_date=d("2026-10-02"))
        at = datetime(2026, 11, 1, 9)
        ids = {}
        for name, fu, done in [
            ("A1", "2026-11-25", False),
            ("A2", "2026-11-30", False),
            ("A3", "2026-11-20", True),
            ("A4", "2026-12-01", False),
            ("A5", "2026-12-05", False),
            ("A6", "2026-12-15", False),
            ("A7", "2026-12-16", False),
            ("A8", None, False),
        ]:
            ids[name] = f.activity(
                conn, description=name, contact_id=c, occurred_at=at, follow_up_date=d(fu) if fu else None, done=done
            )
    return client.get("/api/dashboard").json()


def test_headline_figures(dash):  # R-DASH-1
    h = dash["headline"]
    assert h["open_value_cents"] == 700_000
    assert h["open_count"] == 3
    assert h["expected_cents"] == 430_000  # 1,000×10% + 2,000×50% + 4,000×80%
    assert h["won_this_month_cents"] == 300_000
    assert h["won_this_month_count"] == 1
    assert h["won_today_count"] == 1
    assert h["overdue_count"] == 2
    assert h["late_deal_count"] == 1


def test_twelve_months(dash):  # R-DASH-2
    months = dash["months"]
    assert [m["month"] for m in months] == [f"2026-{i:02d}" for i in range(1, 13)]
    by = {m["month"]: (m["revenue_cents"], m["deals_won"]) for m in months}
    assert by["2026-01"] == (50_000, 1)
    assert by["2026-11"] == (500_000, 1)
    assert by["2026-12"] == (300_000, 1)
    assert sum(m["deals_won"] for m in months) == 3  # W3 is 13 months ago
    assert sum(m["revenue_cents"] for m in months) == 850_000


def test_open_stages(dash):  # R-DASH-3
    assert dash["stages"] == [
        {"stage": "new", "count": 1, "value_cents": 100_000, "expected_cents": 10_000},
        {"stage": "qualified", "count": 0, "value_cents": 0, "expected_cents": 0},
        {"stage": "proposal", "count": 1, "value_cents": 200_000, "expected_cents": 100_000},
        {"stage": "negotiation", "count": 1, "value_cents": 400_000, "expected_cents": 320_000},
    ]


def test_funnel(dash):  # R-DASH-4
    assert [(s["stage"], s["value_cents"], s["count"]) for s in dash["funnel"]] == [
        ("new", 3_150_000, 8),
        ("qualified", 3_050_000, 7),
        ("proposal", 3_050_000, 7),  # L1 counts up to Proposal, the furthest open stage it reached
        ("negotiation", 1_950_000, 5),
        ("won", 1_550_000, 4),
    ]


def test_recent_activity(dash):  # R-DASH-5
    recent = dash["recent"]
    assert len(recent) == 10
    assert recent[0]["description"] == "Moved from Proposal to Won"
    assert recent[0]["deal_name"] == "W1"
    times = [e["at"] for e in recent]
    assert times == sorted(times, reverse=True)


def test_follow_up_groups(dash):  # R-DASH-6
    fu = dash["follow_ups"]
    assert [t["description"] for t in fu["due_now"]] == ["A1", "A2", "A4"]
    assert [t["status"] for t in fu["due_now"]] == ["overdue", "overdue", "today"]
    assert [t["description"] for t in fu["coming_up"]] == ["A5", "A6"]
    assert fu["due_now"][0]["contact_name"] == "Ann"
