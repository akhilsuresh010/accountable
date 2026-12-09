"""Contact endpoints, timeline and delete impact (R-DATA-2, R-DEL-2, R-DEL-4, R-REC-2, R-REC-4)."""

from fastapi import APIRouter, Depends, Response
from sqlalchemy import delete, func, insert, or_, select, update

from .. import rules
from ..auth import CurrentUser, User, require_user
from ..queries import Conn, a, c, contact_rows, d, o, require, require_row, sc, timeline
from ..schemas import ContactIn

router = APIRouter(prefix="/contacts", tags=["contacts"], dependencies=[Depends(require_user)])


def _one(conn, contact_id):
    require_row(conn, c, contact_id, "Contact")
    return contact_rows(conn, c.c.id == contact_id)[0]


@router.get("")
def list_contacts(conn=Conn):
    return contact_rows(conn)


@router.post("", status_code=201)
def create_contact(body: ContactIn, conn=Conn, user: CurrentUser = User):
    require(conn, o, body.organization_id, "organization_id", "an organization")
    t = rules.now()
    new_id = conn.execute(
        insert(c).values(
            **body.model_dump(),
            created_at=t,
            updated_at=t,
            created_by_id=user.id,
            created_by_name=user.name,
            updated_by_id=user.id,
            updated_by_name=user.name,
        )
    ).inserted_primary_key[0]
    return _one(conn, new_id)


@router.get("/{contact_id}")
def get_contact(contact_id: int, conn=Conn):
    return _one(conn, contact_id)


@router.put("/{contact_id}")
def update_contact(contact_id: int, body: ContactIn, conn=Conn, user: CurrentUser = User):
    require_row(conn, c, contact_id, "Contact")
    require(conn, o, body.organization_id, "organization_id", "an organization")
    conn.execute(
        update(c)
        .where(c.c.id == contact_id)
        .values(
            **body.model_dump(),
            updated_at=rules.now(),
            updated_by_id=user.id,
            updated_by_name=user.name,
        )
    )
    return _one(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn=Conn):
    require_row(conn, c, contact_id, "Contact")
    conn.execute(delete(c).where(c.c.id == contact_id))
    return Response(status_code=204)


@router.get("/{contact_id}/timeline")
def contact_timeline(contact_id: int, conn=Conn):
    """Their own activities, plus the activities and stage changes of deals where they're the main contact."""
    require_row(conn, c, contact_id, "Contact")
    their_deals = select(d.c.id).where(d.c.main_contact_id == contact_id)
    return timeline(
        conn,
        or_(a.c.contact_id == contact_id, a.c.deal_id.in_(their_deals)),
        sc.c.deal_id.in_(their_deals),
    )


@router.get("/{contact_id}/delete-impact")
def delete_impact(contact_id: int, conn=Conn):
    row = require_row(conn, c, contact_id, "Contact")

    def count(table, col) -> int:
        return conn.execute(select(func.count()).select_from(table).where(col == contact_id)).scalar_one()

    return {"name": row.name, "activities": count(a, a.c.contact_id), "deals": count(d, d.c.main_contact_id)}
