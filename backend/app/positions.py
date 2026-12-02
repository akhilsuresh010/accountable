"""Card order within a pipeline column (R-PIPE-4, spec 2.3).

Lower positions sit higher in the column. A drop between two cards takes the
midpoint of their positions; a drop at the top or bottom takes the
neighbour's position minus or plus 1. When a gap gets under 1e-6 the column
is renumbered 1, 2, 3… in the same transaction, and the drop is placed again.
"""

from __future__ import annotations

from sqlalchemy import func, select, update
from sqlalchemy.engine import Connection

from . import db

MIN_GAP = 1e-6


def position_between(before: float | None, after: float | None) -> float | None:
    """The position between the card above (before) and below (after), or None if the gap is too small."""
    if before is None and after is None:
        return 1.0
    if before is None:
        return after - 1.0
    if after is None:
        return before + 1.0
    if after - before < MIN_GAP:
        return None
    return (before + after) / 2


def _position_of(conn: Connection, deal_id: int | None) -> float | None:
    if deal_id is None:
        return None
    return conn.execute(select(db.deals.c.position).where(db.deals.c.id == deal_id)).scalar_one()


def renumber(conn: Connection, stage: str) -> None:
    ids = conn.execute(
        select(db.deals.c.id).where(db.deals.c.stage == stage).order_by(db.deals.c.position, db.deals.c.id)
    ).scalars()
    for i, deal_id in enumerate(list(ids), start=1):
        conn.execute(update(db.deals).where(db.deals.c.id == deal_id).values(position=float(i)))


def place(conn: Connection, deal_id: int, stage: str, before_id: int | None, after_id: int | None) -> float:
    """Put a deal in `stage` between two neighbours, and return its new position."""
    pos = position_between(_position_of(conn, before_id), _position_of(conn, after_id))
    if pos is None:
        renumber(conn, stage)
        pos = position_between(_position_of(conn, before_id), _position_of(conn, after_id))
    conn.execute(update(db.deals).where(db.deals.c.id == deal_id).values(stage=stage, position=pos))
    return pos


def top_position(conn: Connection, stage: str) -> float:
    """A position above every card in the column (R-PIPE-7: new cards go on top)."""
    lowest = conn.execute(select(func.min(db.deals.c.position)).where(db.deals.c.stage == stage)).scalar()
    return 1.0 if lowest is None else lowest - 1.0
