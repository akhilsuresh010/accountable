"""Delete rules enforced by the database (R-DEL-3 to R-DEL-6)."""

import pytest
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError

from app import db

from . import factory as f


def count(conn, table, *where):
    return conn.execute(select(func.count()).select_from(table).where(*where)).scalar_one()


def test_foreign_keys_are_on(engine):
    with engine.connect() as conn:
        assert conn.exec_driver_sql("PRAGMA foreign_keys").scalar() == 1


def test_deleting_organization_keeps_contacts_and_deals(engine):  # R-DEL-3
    with engine.begin() as conn:
        o = f.org(conn)
        c = f.contact(conn, organization_id=o)
        dl = f.deal(conn, organization_id=o)
        conn.execute(delete(db.organizations).where(db.organizations.c.id == o))
        assert conn.execute(select(db.contacts.c.organization_id).where(db.contacts.c.id == c)).scalar_one() is None
        assert conn.execute(select(db.deals.c.organization_id).where(db.deals.c.id == dl)).scalar_one() is None


def test_deleting_contact_deletes_their_activities_and_keeps_deals(engine):  # R-DEL-4
    with engine.begin() as conn:
        c = f.contact(conn)
        dl = f.deal(conn, main_contact_id=c)
        f.activity(conn, contact_id=c)
        deal_act = f.activity(conn, deal_id=dl)
        conn.execute(delete(db.contacts).where(db.contacts.c.id == c))
        assert count(conn, db.activities, db.activities.c.contact_id == c) == 0
        assert conn.execute(select(db.deals.c.main_contact_id).where(db.deals.c.id == dl)).scalar_one() is None
        assert count(conn, db.activities, db.activities.c.id == deal_act) == 1


def test_deleting_deal_deletes_activities_and_stage_changes(engine):  # R-DEL-5
    with engine.begin() as conn:
        dl = f.deal(conn)
        f.activity(conn, deal_id=dl)
        f.stage_change(conn, dl, "new", "qualified")
        conn.execute(delete(db.deals).where(db.deals.c.id == dl))
        assert count(conn, db.activities) == 0
        assert count(conn, db.stage_changes) == 0


def test_deleting_activity_deletes_only_that_activity(engine):  # R-DEL-6
    with engine.begin() as conn:
        c = f.contact(conn)
        a1 = f.activity(conn, contact_id=c)
        f.activity(conn, contact_id=c)
        conn.execute(delete(db.activities).where(db.activities.c.id == a1))
        assert count(conn, db.activities) == 1
        assert count(conn, db.contacts) == 1


@pytest.mark.parametrize(
    "bad",
    [
        lambda conn: f.contact(conn, status="vip"),
        lambda conn: f.deal(conn, stage="closed", probability=10),
        lambda conn: f.deal(conn, value_cents=-1),
        lambda conn: f.deal(conn, probability=101),
        lambda conn: f.activity(conn),  # neither contact nor deal
        lambda conn: f.activity(conn, contact_id=f.contact(conn), deal_id=f.deal(conn)),  # both
        lambda conn: f.activity(conn, type="meeting", contact_id=f.contact(conn)),
    ],
)
def test_check_constraints(engine, bad):  # R-DATA-2 to R-DATA-6
    with pytest.raises(IntegrityError):
        with engine.begin() as conn:
            bad(conn)
