"""Global top-bar search endpoint (R-SEARCH-1)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select

from ..auth import require_user
from ..queries import Conn, c, d, o

router = APIRouter(prefix="/search", tags=["search"], dependencies=[Depends(require_user)])

MAX_PER_GROUP = 8


def _match_table(conn, table, term: str) -> list[dict]:
    pattern = term.lower()
    stmt = (
        select(table.c.id, table.c.name)
        .where(func.lower(table.c.name).contains(pattern, autoescape=True))
        .order_by(table.c.name, table.c.id)
        .limit(MAX_PER_GROUP)
    )
    return [{"id": row.id, "name": row.name} for row in conn.execute(stmt)]


@router.get("")
def search(q: str = Query(default=""), conn=Conn) -> dict:
    term = q.strip()
    if not term:
        return {"organizations": [], "contacts": [], "deals": []}
    return {
        "organizations": _match_table(conn, o, term),
        "contacts": _match_table(conn, c, term),
        "deals": _match_table(conn, d, term),
    }
