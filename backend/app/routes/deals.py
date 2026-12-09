"""Deal endpoints: create, edit, move, timeline, delete impact.

R-DATA-3, R-DATA-5, R-DATA-7, R-DATA-8, R-DEL-5, R-PIPE-3, R-PIPE-4, R-PIPE-6, R-PIPE-7.
"""

from fastapi import APIRouter, Depends, Response
from sqlalchemy import delete, func, insert, select, update

from .. import positions, rules
from ..auth import CurrentUser, User, require_user
from ..errors import FieldError
from ..queries import Conn, a, c, d, deal_rows, o, one_deal, require, require_row, sc, timeline
from ..schemas import DealIn, MoveIn

router = APIRouter(prefix="/deals", tags=["deals"], dependencies=[Depends(require_user)])


def _check_links(conn, body: DealIn) -> None:
    require(conn, o, body.organization_id, "organization_id", "an organization")
    require(conn, c, body.main_contact_id, "main_contact_id", "a contact")


def _change_stage(conn, deal_id: int, from_stage: str, stage: str, close_date, user: CurrentUser) -> dict:
    """What changes when a deal moves to another stage, and the stage change entry (R-DATA-5, R-DATA-7, R-DATA-8)."""
    conn.execute(
        insert(sc).values(
            deal_id=deal_id,
            from_stage=from_stage,
            to_stage=stage,
            changed_at=rules.now(),
            changed_by_id=user.id,
            changed_by_name=user.name,
        )
    )
    return {
        "stage": stage,
        "probability": rules.default_probability(stage),
        "close_date": rules.close_date_for(stage, close_date, rules.today()),
    }


@router.get("")
def list_deals(conn=Conn):
    return deal_rows(conn)


@router.post("", status_code=201)
def create_deal(body: DealIn, conn=Conn, user: CurrentUser = User):
    _check_links(conn, body)
    t = rules.now()
    values = body.model_dump()
    if values["probability"] is None:
        values["probability"] = rules.default_probability(body.stage)
    values["close_date"] = rules.close_date_for(body.stage, body.close_date, rules.today())
    values["position"] = positions.top_position(conn, body.stage)
    new_id = conn.execute(
        insert(d).values(
            **values,
            created_at=t,
            updated_at=t,
            created_by_id=user.id,
            created_by_name=user.name,
            updated_by_id=user.id,
            updated_by_name=user.name,
        )
    ).inserted_primary_key[0]
    return one_deal(conn, new_id)


@router.get("/{deal_id}")
def get_deal(deal_id: int, conn=Conn):
    return one_deal(conn, deal_id)


@router.put("/{deal_id}")
def update_deal(deal_id: int, body: DealIn, conn=Conn, user: CurrentUser = User):
    current = require_row(conn, d, deal_id, "Deal")
    _check_links(conn, body)
    values = body.model_dump()
    if body.stage != current.stage:
        changed = _change_stage(conn, deal_id, current.stage, body.stage, body.close_date, user)
        # A probability typed into the same form as the stage change is kept;
        # one carried over unchanged from before is replaced by the new stage's.
        if body.probability is not None and body.probability != current.probability:
            changed["probability"] = body.probability
        values.update(changed, position=positions.top_position(conn, body.stage))
    elif values["probability"] is None:
        values["probability"] = current.probability
    conn.execute(
        update(d)
        .where(d.c.id == deal_id)
        .values(
            **values,
            updated_at=rules.now(),
            updated_by_id=user.id,
            updated_by_name=user.name,
        )
    )
    return one_deal(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn=Conn):
    require_row(conn, d, deal_id, "Deal")
    conn.execute(delete(d).where(d.c.id == deal_id))
    return Response(status_code=204)


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, body: MoveIn, conn=Conn, user: CurrentUser = User):
    """Drop a card in a column between two neighbours (R-PIPE-3, R-PIPE-4)."""
    deal = require_row(conn, d, deal_id, "Deal")
    for field, neighbour in (("before_id", body.before_id), ("after_id", body.after_id)):
        if neighbour is None:
            continue
        stage = conn.execute(select(d.c.stage).where(d.c.id == neighbour)).scalar()
        if stage != body.stage or neighbour == deal_id:
            raise FieldError(field, "The card next to the drop is not in that column")
    updates: dict = {"updated_at": rules.now(), "updated_by_id": user.id, "updated_by_name": user.name}
    if body.stage != deal.stage:
        updates.update(_change_stage(conn, deal_id, deal.stage, body.stage, deal.close_date, user))
    conn.execute(update(d).where(d.c.id == deal_id).values(**updates))
    positions.place(conn, deal_id, body.stage, body.before_id, body.after_id)
    return one_deal(conn, deal_id)


@router.get("/{deal_id}/timeline")
def deal_timeline(deal_id: int, conn=Conn):
    require_row(conn, d, deal_id, "Deal")
    return timeline(conn, a.c.deal_id == deal_id, sc.c.deal_id == deal_id)


@router.get("/{deal_id}/delete-impact")
def delete_impact(deal_id: int, conn=Conn):
    row = require_row(conn, d, deal_id, "Deal")

    def count(table, col) -> int:
        return conn.execute(select(func.count()).select_from(table).where(col == deal_id)).scalar_one()

    return {"name": row.name, "activities": count(a, a.c.deal_id), "stage_changes": count(sc, sc.c.deal_id)}
