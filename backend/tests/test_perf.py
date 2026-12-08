"""R-TBL-5: with 500 of each record, the lists come back whole and fast."""

import time

import pytest
from sqlalchemy import insert

from app import db

from .factory import T


@pytest.mark.no_cover  # coverage tracing slows requests enough to break the time limits
def test_lists_with_500_records(client, engine):
    with engine.begin() as conn:
        conn.execute(insert(db.organizations), [dict(name=f"Org {i}", created_at=T, updated_at=T) for i in range(500)])
        conn.execute(
            insert(db.contacts),
            [
                dict(name=f"Person {i}", status="lead", organization_id=i % 500 + 1, created_at=T, updated_at=T)
                for i in range(500)
            ],
        )
        conn.execute(
            insert(db.deals),
            [
                dict(
                    name=f"Deal {i}",
                    stage="proposal",
                    value_cents=1000 * i,
                    probability=50,
                    position=float(i),
                    organization_id=i % 500 + 1,
                    main_contact_id=i % 500 + 1,
                    created_at=T,
                    updated_at=T,
                )
                for i in range(500)
            ],
        )
        conn.execute(
            insert(db.activities),
            [
                dict(
                    type="call",
                    description="x",
                    occurred_at=T,
                    contact_id=i % 500 + 1,
                    done=False,
                    created_at=T,
                    updated_at=T,
                )
                for i in range(500)
            ],
        )
    for path in ("/api/organizations", "/api/contacts", "/api/deals"):
        client.get(path)  # warm up
        start = time.perf_counter()
        r = client.get(path)
        elapsed = time.perf_counter() - start
        assert r.status_code == 200
        assert len(r.json()) == 500
        assert elapsed < 0.3, f"{path} took {elapsed:.3f}s"
    start = time.perf_counter()
    assert client.get("/api/dashboard").status_code == 200
    assert time.perf_counter() - start < 0.5
