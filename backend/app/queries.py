"""Queries shared by several routes: deal rows, activity rows and timeline entries."""

from __future__ import annotations

from collections.abc import Iterator

from fastapi import Depends
from sqlalchemy import exists, select
from sqlalchemy.engine import Connection

from . import db, rules
from .errors import FieldError, not_found

o, c, d, a, sc = db.organizations, db.contacts, db.deals, db.activities, db.stage_changes


def get_conn() -> Iterator[Connection]:
    """One transaction per request: everything is saved at once, or not at all."""
    with db.get_engine().begin() as conn:
        yield conn


Conn = Depends(get_conn)


def expected_cents(value_cents_times_probability: int) -> int:
    """Value × probability, in whole cents, rounding halves up."""
    return (value_cents_times_probability + 50) // 100


def require(conn: Connection, table, record_id: int | None, field: str, label: str) -> None:
    if record_id is not None and not conn.execute(select(exists().where(table.c.id == record_id))).scalar():
        raise FieldError(field, f"Choose {label} from the list")


def require_row(conn: Connection, table, record_id: int, kind: str):
    row = conn.execute(select(table).where(table.c.id == record_id)).first()
    if row is None:
        raise not_found(kind)
    return row


# Deals --------------------------------------------------------------------

DEAL_QUERY = select(d, o.c.name.label("organization_name"), c.c.name.label("main_contact_name")).select_from(
    d.outerjoin(o, d.c.organization_id == o.c.id).outerjoin(c, d.c.main_contact_id == c.c.id)
)


def deal_out(row, today=None) -> dict:
    out = dict(row._mapping)
    out["expected_value_cents"] = expected_cents(out["value_cents"] * out["probability"])
    out["is_late"] = rules.is_late(out["stage"], out["close_date"], today or rules.today())
    return out


def deal_rows(conn: Connection, *where) -> list[dict]:
    today = rules.today()
    rows = conn.execute(DEAL_QUERY.where(*where).order_by(d.c.stage, d.c.position, d.c.id))
    return [deal_out(r, today=today) for r in rows]


def one_deal(conn: Connection, deal_id: int) -> dict:
    rows = deal_rows(conn, d.c.id == deal_id)
    if not rows:
        raise not_found("Deal")
    return rows[0]


# Contacts -----------------------------------------------------------------

CONTACT_QUERY = select(c, o.c.name.label("organization_name")).select_from(
    c.outerjoin(o, c.c.organization_id == o.c.id)
)


def contact_rows(conn: Connection, *where) -> list[dict]:
    return [dict(r._mapping) for r in conn.execute(CONTACT_QUERY.where(*where).order_by(c.c.name, c.c.id))]


# Activities and timelines -------------------------------------------------

ACTIVITY_QUERY = select(a, d.c.name.label("deal_name"), c.c.name.label("contact_name")).select_from(
    a.outerjoin(d, a.c.deal_id == d.c.id).outerjoin(c, a.c.contact_id == c.c.id)
)

STAGE_QUERY = select(sc, d.c.name.label("deal_name")).select_from(sc.join(d, sc.c.deal_id == d.c.id))


def activity_entry(row) -> dict:
    m = row._mapping
    return {
        "kind": "activity",
        "id": m["id"],
        "at": m["occurred_at"],
        "type": m["type"],
        "description": m["description"],
        "occurred_at": m["occurred_at"],
        "contact_id": m["contact_id"],
        "contact_name": m["contact_name"],
        "deal_id": m["deal_id"],
        "deal_name": m["deal_name"],
        "follow_up_date": m["follow_up_date"],
        "done": m["done"],
        "task_status": rules.task_status(m["follow_up_date"], m["done"], rules.today()),
        "from_stage": None,
        "to_stage": None,
        "created_by_id": m["created_by_id"],
        "created_by_name": m["created_by_name"],
        "updated_by_id": m["updated_by_id"],
        "updated_by_name": m["updated_by_name"],
        "author_name": m["created_by_name"],
    }


def stage_entry(row) -> dict:
    m = row._mapping
    return {
        "kind": "stage_change",
        "id": m["id"],
        "at": m["changed_at"],
        "type": "stage_change",
        "description": f"Moved from {rules.STAGE_NAMES[m['from_stage']]} to {rules.STAGE_NAMES[m['to_stage']]}",
        "occurred_at": m["changed_at"],
        "contact_id": None,
        "contact_name": None,
        "deal_id": m["deal_id"],
        "deal_name": m["deal_name"],
        "follow_up_date": None,
        "done": False,
        "task_status": None,
        "from_stage": m["from_stage"],
        "to_stage": m["to_stage"],
        "created_by_id": m["changed_by_id"],
        "created_by_name": m["changed_by_name"],
        "updated_by_id": m["changed_by_id"],
        "updated_by_name": m["changed_by_name"],
        "changed_by_id": m["changed_by_id"],
        "changed_by_name": m["changed_by_name"],
        "author_name": m["changed_by_name"],
    }


def one_activity(conn: Connection, activity_id: int) -> dict:
    row = conn.execute(ACTIVITY_QUERY.where(a.c.id == activity_id)).first()
    if row is None:
        raise not_found("Activity")
    return activity_entry(row)


def timeline(conn: Connection, activity_where, stage_where, limit: int | None = None) -> list[dict]:
    """Activities and stage changes, newest first (R-REC-4)."""
    aq = ACTIVITY_QUERY.where(activity_where).order_by(a.c.occurred_at.desc(), a.c.id.desc())
    sq = STAGE_QUERY.where(stage_where).order_by(sc.c.changed_at.desc(), sc.c.id.desc())
    if limit:
        aq, sq = aq.limit(limit), sq.limit(limit)
    entries = [activity_entry(r) for r in conn.execute(aq)] + [stage_entry(r) for r in conn.execute(sq)]
    entries.sort(key=lambda e: (e["at"], e["kind"] == "stage_change", e["id"]), reverse=True)
    return entries[:limit] if limit else entries
