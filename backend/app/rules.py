"""Business rules: stages, probabilities, "today", late deals, task status."""

from __future__ import annotations

import os
from datetime import date, datetime


def today() -> date:
    """The server's local date. ACCOUNTABLE_TODAY fixes it (tests use this)."""
    fixed = os.environ.get("ACCOUNTABLE_TODAY")
    return date.fromisoformat(fixed) if fixed else date.today()


def now() -> datetime:
    """The current local time, on the date that today() returns."""
    current = datetime.now().replace(microsecond=0)
    return datetime.combine(today(), current.time())


STAGES: list[dict] = [
    {"key": "new", "name": "New", "probability": 10, "open": True},
    {"key": "qualified", "name": "Qualified", "probability": 25, "open": True},
    {"key": "proposal", "name": "Proposal", "probability": 50, "open": True},
    {"key": "negotiation", "name": "Negotiation", "probability": 75, "open": True},
    {"key": "won", "name": "Won", "probability": 100, "open": False},
    {"key": "lost", "name": "Lost", "probability": 0, "open": False},
]
STAGE_KEYS = [s["key"] for s in STAGES]
OPEN_STAGES = [s["key"] for s in STAGES if s["open"]]
CLOSED_STAGES = ("won", "lost")
STAGE_NAMES = {s["key"]: s["name"] for s in STAGES}
STAGE_INDEX = {k: i for i, k in enumerate(STAGE_KEYS)}

STATUSES: list[dict] = [
    {"key": "lead", "name": "Lead"},
    {"key": "qualified", "name": "Qualified"},
    {"key": "customer", "name": "Customer"},
]
ACTIVITY_TYPES: list[dict] = [
    {"key": "note", "name": "Note"},
    {"key": "call", "name": "Call"},
    {"key": "email", "name": "Email"},
]


def default_probability(stage: str) -> int:
    return next(s["probability"] for s in STAGES if s["key"] == stage)


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def close_date_for(stage: str, close_date: date | None, on: date) -> date | None:
    """R-DATA-8: moving to Won or Lost sets an empty or future close date to today."""
    if stage in CLOSED_STAGES and (close_date is None or close_date > on):
        return on
    return close_date


def is_late(stage: str, close_date: date | None, on: date) -> bool:
    """R-TBL-8: open and past its close date."""
    return is_open(stage) and close_date is not None and close_date < on


def task_status(follow_up_date: date | None, done: bool, on: date) -> str | None:
    """R-ACT-2: None when the activity isn't a task."""
    if follow_up_date is None or done:
        return None
    if follow_up_date < on:
        return "overdue"
    if follow_up_date == on:
        return "today"
    return "upcoming"


def furthest_stage(current: str, changes: list[tuple[str, str]]) -> str | None:
    """R-DASH-4: the latest stage, New to Won, a deal has been in.

    Lost deals count up to the furthest open stage they reached, so Lost itself
    never counts, and a deal that was lost from the start counts nowhere.
    """
    seen = {current} | {s for change in changes for s in change}
    if current == "lost":
        candidates = [s for s in seen if s in OPEN_STAGES]
    else:
        candidates = [s for s in seen if s != "lost"]
    if not candidates:
        return None
    return max(candidates, key=STAGE_INDEX.__getitem__)
