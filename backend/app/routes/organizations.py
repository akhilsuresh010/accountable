"""Organization endpoints and delete impact (R-DATA-1, R-DEL-2, R-DEL-3, R-REC-1)."""

from fastapi import APIRouter, Depends, Response
from sqlalchemy import delete, func, insert, select, update

from .. import rules
from ..auth import CurrentUser, User, require_user
from ..queries import Conn, c, contact_rows, d, deal_rows, o, require_row
from ..schemas import OrganizationIn

router = APIRouter(prefix="/organizations", tags=["organizations"], dependencies=[Depends(require_user)])

_open = d.c.stage.in_(rules.OPEN_STAGES)
LIST_QUERY = select(
    o,
    select(func.count()).where(c.c.organization_id == o.c.id).correlate(o).scalar_subquery().label("contact_count"),
    select(func.count())
    .where(d.c.organization_id == o.c.id, _open)
    .correlate(o)
    .scalar_subquery()
    .label("open_deal_count"),
    select(func.coalesce(func.sum(d.c.value_cents), 0))
    .where(d.c.organization_id == o.c.id, _open)
    .correlate(o)
    .scalar_subquery()
    .label("open_value_cents"),
)


def _rows(conn, *where):
    return [dict(r._mapping) for r in conn.execute(LIST_QUERY.where(*where).order_by(o.c.name, o.c.id))]


def _one(conn, org_id):
    require_row(conn, o, org_id, "Organization")
    return _rows(conn, o.c.id == org_id)[0]


@router.get("")
def list_organizations(conn=Conn):
    return _rows(conn)


@router.post("", status_code=201)
def create_organization(body: OrganizationIn, conn=Conn, user: CurrentUser = User):
    t = rules.now()
    new_id = conn.execute(
        insert(o).values(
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


@router.get("/{org_id}")
def get_organization(org_id: int, conn=Conn):
    return _one(conn, org_id)


@router.put("/{org_id}")
def update_organization(org_id: int, body: OrganizationIn, conn=Conn, user: CurrentUser = User):
    require_row(conn, o, org_id, "Organization")
    conn.execute(
        update(o)
        .where(o.c.id == org_id)
        .values(
            **body.model_dump(),
            updated_at=rules.now(),
            updated_by_id=user.id,
            updated_by_name=user.name,
        )
    )
    return _one(conn, org_id)


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int, conn=Conn):
    require_row(conn, o, org_id, "Organization")
    conn.execute(delete(o).where(o.c.id == org_id))
    return Response(status_code=204)


@router.get("/{org_id}/related")
def related(org_id: int, conn=Conn):
    require_row(conn, o, org_id, "Organization")
    return {
        "contacts": contact_rows(conn, c.c.organization_id == org_id),
        "deals": deal_rows(conn, d.c.organization_id == org_id),
    }


@router.get("/{org_id}/delete-impact")
def delete_impact(org_id: int, conn=Conn):
    row = require_row(conn, o, org_id, "Organization")

    def count(table, col) -> int:
        return conn.execute(select(func.count()).select_from(table).where(col == org_id)).scalar_one()

    return {"name": row.name, "contacts": count(c, c.c.organization_id), "deals": count(d, d.c.organization_id)}
