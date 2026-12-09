"""Every dashboard figure in one response, worked out on each load (R-DASH-1 to R-DASH-7)."""

from collections import defaultdict
from datetime import date, timedelta
from typing import TypedDict

from fastapi import APIRouter, Depends
from sqlalchemy import select, true

from .. import rules
from ..auth import require_user
from ..queries import ACTIVITY_QUERY, Conn, a, activity_entry, deal_rows, expected_cents, sc, timeline

router = APIRouter(tags=["dashboard"], dependencies=[Depends(require_user)])

COMING_UP_DAYS = 14


class _MonthSummary(TypedDict):
    month: str
    revenue_cents: int
    deals_won: int


def _month_key(day: date) -> str:
    return f"{day.year}-{day.month:02d}"


def _last_twelve_months(today: date) -> list[str]:
    index = today.year * 12 + today.month - 1
    return [f"{i // 12}-{i % 12 + 1:02d}" for i in range(index - 11, index + 1)]


@router.get("/dashboard")
def dashboard(conn=Conn):
    today = rules.today()
    deals = deal_rows(conn)
    open_deals = [x for x in deals if rules.is_open(x["stage"])]
    won = [x for x in deals if x["stage"] == "won" and x["close_date"]]
    won_this_month = [x for x in won if _month_key(x["close_date"]) == _month_key(today)]

    tasks = [
        {**entry, "status": entry["task_status"]}
        for entry in (
            activity_entry(r)
            for r in conn.execute(
                ACTIVITY_QUERY.where(
                    a.c.done.is_(False),
                    a.c.follow_up_date.is_not(None),
                    a.c.follow_up_date <= today + timedelta(days=COMING_UP_DAYS),
                ).order_by(a.c.follow_up_date, a.c.id)
            )
        )
    ]
    due_now = [t for t in tasks if t["status"] in ("overdue", "today")]
    coming_up = [t for t in tasks if t["status"] == "upcoming"]
    overdue_count = sum(1 for r in conn.execute(select(a.c.id).where(a.c.done.is_(False), a.c.follow_up_date < today)))

    months: dict[str, _MonthSummary] = {
        m: {"month": m, "revenue_cents": 0, "deals_won": 0} for m in _last_twelve_months(today)
    }
    for x in won:
        m = months.get(_month_key(x["close_date"]))
        if m:
            m["revenue_cents"] += x["value_cents"]
            m["deals_won"] += 1

    stages = []
    for stage in rules.OPEN_STAGES:
        in_stage = [x for x in open_deals if x["stage"] == stage]
        stages.append(
            {
                "stage": stage,
                "count": len(in_stage),
                "value_cents": sum(x["value_cents"] for x in in_stage),
                "expected_cents": expected_cents(sum(x["value_cents"] * x["probability"] for x in in_stage)),
            }
        )

    changes = defaultdict(list)
    for r in conn.execute(select(sc.c.deal_id, sc.c.from_stage, sc.c.to_stage)):
        changes[r.deal_id].append((r.from_stage, r.to_stage))
    furthest = [
        (rules.STAGE_INDEX[f], x["value_cents"])
        for x in deals
        if (f := rules.furthest_stage(x["stage"], changes[x["id"]])) is not None
    ]
    funnel = [
        {
            "stage": stage,
            "value_cents": sum(v for i, v in furthest if i >= rules.STAGE_INDEX[stage]),
            "count": sum(1 for i, _ in furthest if i >= rules.STAGE_INDEX[stage]),
        }
        for stage in ("new", "qualified", "proposal", "negotiation", "won")
    ]

    return {
        "today": today,
        "headline": {
            "open_value_cents": sum(x["value_cents"] for x in open_deals),
            "open_count": len(open_deals),
            "expected_cents": expected_cents(sum(x["value_cents"] * x["probability"] for x in open_deals)),
            "won_this_month_cents": sum(x["value_cents"] for x in won_this_month),
            "won_this_month_count": len(won_this_month),
            "won_today_count": sum(1 for x in won if x["close_date"] == today),
            "overdue_count": overdue_count,
            "due_now_count": len(due_now),
            "late_deal_count": sum(1 for x in open_deals if x["is_late"]),
        },
        "months": list(months.values()),
        "stages": stages,
        "funnel": funnel,
        "recent": timeline(conn, true(), true(), limit=10),
        "follow_ups": {"due_now": due_now, "coming_up": coming_up},
    }
