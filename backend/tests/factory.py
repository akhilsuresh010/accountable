"""Small helpers to put records straight into the database in tests."""

from datetime import date, datetime

from sqlalchemy import insert

from app import db

T = datetime(2026, 11, 1, 9, 0)


def org(conn, name="Acme", **kw):
    return conn.execute(
        insert(db.organizations).values(name=name, created_at=T, updated_at=T, **kw)
    ).inserted_primary_key[0]


def contact(conn, name="Pat Lee", status="lead", **kw):
    return conn.execute(
        insert(db.contacts).values(name=name, status=status, created_at=T, updated_at=T, **kw)
    ).inserted_primary_key[0]


def deal(conn, name="Deal", stage="new", value_cents=100_000, probability=None, position=1.0, **kw):
    from app.rules import default_probability

    return conn.execute(
        insert(db.deals).values(
            name=name,
            stage=stage,
            value_cents=value_cents,
            probability=default_probability(stage) if probability is None else probability,
            position=position,
            created_at=T,
            updated_at=T,
            **kw,
        )
    ).inserted_primary_key[0]


def activity(conn, description="Called", type="call", occurred_at=T, **kw):
    return conn.execute(
        insert(db.activities).values(
            type=type,
            description=description,
            occurred_at=occurred_at,
            done=kw.pop("done", False),
            created_at=T,
            updated_at=T,
            **kw,
        )
    ).inserted_primary_key[0]


def stage_change(conn, deal_id, from_stage, to_stage, changed_at=T):
    return conn.execute(
        insert(db.stage_changes).values(
            deal_id=deal_id, from_stage=from_stage, to_stage=to_stage, changed_at=changed_at
        )
    ).inserted_primary_key[0]


def d(s: str) -> date:
    return date.fromisoformat(s)
