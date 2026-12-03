"""Rules module: stages, probabilities, close dates, late deals, task status, furthest stage."""

from datetime import date, timedelta

from app import rules

TODAY = date(2026, 12, 1)


def test_today_is_fixed_in_tests():
    assert rules.today() == TODAY


def test_stages_in_order_with_only_won_and_lost_closed():  # R-DATA-6
    assert [s["key"] for s in rules.STAGES] == ["new", "qualified", "proposal", "negotiation", "won", "lost"]
    assert [s["name"] for s in rules.STAGES] == ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
    assert [s["key"] for s in rules.STAGES if not s["open"]] == ["won", "lost"]


def test_stage_probabilities():  # R-DATA-7
    assert {s["key"]: s["probability"] for s in rules.STAGES} == {
        "new": 10,
        "qualified": 25,
        "proposal": 50,
        "negotiation": 75,
        "won": 100,
        "lost": 0,
    }
    assert rules.default_probability("proposal") == 50


def test_close_date_on_won_and_lost():  # R-DATA-8
    past = TODAY - timedelta(days=10)
    future = TODAY + timedelta(days=10)
    for stage in ("won", "lost"):
        assert rules.close_date_for(stage, None, TODAY) == TODAY
        assert rules.close_date_for(stage, future, TODAY) == TODAY
        assert rules.close_date_for(stage, past, TODAY) == past
        assert rules.close_date_for(stage, TODAY, TODAY) == TODAY
    assert rules.close_date_for("proposal", future, TODAY) == future
    assert rules.close_date_for("proposal", None, TODAY) is None


def test_late_only_when_open_and_close_date_before_today():  # R-TBL-8
    yesterday = TODAY - timedelta(days=1)
    assert rules.is_late("proposal", yesterday, TODAY)
    assert not rules.is_late("proposal", TODAY, TODAY)
    assert not rules.is_late("proposal", None, TODAY)
    assert not rules.is_late("won", yesterday, TODAY)
    assert not rules.is_late("lost", yesterday, TODAY)


def test_task_status():  # R-ACT-2, R-ACT-3
    assert rules.task_status(TODAY - timedelta(days=1), False, TODAY) == "overdue"
    assert rules.task_status(TODAY, False, TODAY) == "today"
    assert rules.task_status(TODAY + timedelta(days=1), False, TODAY) == "upcoming"
    assert rules.task_status(TODAY - timedelta(days=1), True, TODAY) is None
    assert rules.task_status(None, False, TODAY) is None


def test_furthest_stage():  # R-DASH-4
    assert rules.furthest_stage("proposal", []) == "proposal"
    # moved back from negotiation to qualified: furthest is still negotiation
    assert rules.furthest_stage("qualified", [("new", "negotiation"), ("negotiation", "qualified")]) == "negotiation"
    assert rules.furthest_stage("won", [("negotiation", "won")]) == "won"
    # lost deals count up to the furthest open stage they reached
    assert (
        rules.furthest_stage("lost", [("new", "qualified"), ("qualified", "proposal"), ("proposal", "lost")])
        == "proposal"
    )
    assert rules.furthest_stage("lost", []) is None
