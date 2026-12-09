"""Activity endpoints and marking tasks done (R-DATA-4, R-ACT-1 to R-ACT-3, R-DEL-6, R-REC-5)."""

from fastapi import APIRouter, Depends, Response
from sqlalchemy import delete, insert, update

from .. import rules
from ..auth import CurrentUser, User, require_user
from ..errors import FieldError
from ..queries import Conn, a, c, d, one_activity, require, require_row
from ..schemas import ActivityIn, DoneIn

router = APIRouter(prefix="/activities", tags=["activities"], dependencies=[Depends(require_user)])


def _values(conn, body: ActivityIn) -> dict:
    if (body.contact_id is None) == (body.deal_id is None):
        raise FieldError("contact_id", "Choose a contact or a deal, but not both")
    require(conn, c, body.contact_id, "contact_id", "a contact")
    require(conn, d, body.deal_id, "deal_id", "a deal")
    values = body.model_dump()
    values["occurred_at"] = values["occurred_at"] or rules.now()
    values["done"] = bool(body.done and body.follow_up_date)  # "Done" only applies to a follow-up
    return values


@router.post("", status_code=201)
def create_activity(body: ActivityIn, conn=Conn, user: CurrentUser = User):
    t = rules.now()
    new_id = conn.execute(
        insert(a).values(
            **_values(conn, body),
            created_at=t,
            updated_at=t,
            created_by_id=user.id,
            created_by_name=user.name,
            updated_by_id=user.id,
            updated_by_name=user.name,
        )
    ).inserted_primary_key[0]
    return one_activity(conn, new_id)


@router.get("/{activity_id}")
def get_activity(activity_id: int, conn=Conn):
    return one_activity(conn, activity_id)


@router.put("/{activity_id}")
def update_activity(activity_id: int, body: ActivityIn, conn=Conn, user: CurrentUser = User):
    require_row(conn, a, activity_id, "Activity")
    conn.execute(
        update(a)
        .where(a.c.id == activity_id)
        .values(
            **_values(conn, body),
            updated_at=rules.now(),
            updated_by_id=user.id,
            updated_by_name=user.name,
        )
    )
    return one_activity(conn, activity_id)


@router.post("/{activity_id}/done")
def mark_done(activity_id: int, body: DoneIn, conn=Conn, user: CurrentUser = User):
    require_row(conn, a, activity_id, "Activity")
    conn.execute(
        update(a)
        .where(a.c.id == activity_id)
        .values(
            done=body.done,
            updated_at=rules.now(),
            updated_by_id=user.id,
            updated_by_name=user.name,
        )
    )
    return one_activity(conn, activity_id)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn=Conn):
    require_row(conn, a, activity_id, "Activity")
    conn.execute(delete(a).where(a.c.id == activity_id))
    return Response(status_code=204)
