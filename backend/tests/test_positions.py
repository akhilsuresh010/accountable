"""Card order within a pipeline column (R-PIPE-4)."""

from itertools import pairwise

from sqlalchemy import insert, select

from app import db, positions
from app.rules import now


def make_deal(conn, name, stage="new", position=1.0):
    t = now()
    return conn.execute(
        insert(db.deals).values(
            name=name,
            stage=stage,
            value_cents=100,
            probability=10,
            position=position,
            created_at=t,
            updated_at=t,
        )
    ).inserted_primary_key[0]


def column(conn, stage="new"):
    rows = conn.execute(
        select(db.deals.c.name).where(db.deals.c.stage == stage).order_by(db.deals.c.position, db.deals.c.id)
    )
    return [r.name for r in rows]


def test_position_between():
    assert positions.position_between(None, None) == 1.0
    assert positions.position_between(None, 5.0) == 4.0
    assert positions.position_between(5.0, None) == 6.0
    assert positions.position_between(1.0, 2.0) == 1.5
    assert positions.position_between(1.0, 1.0 + 1e-7) is None


def test_move_to_top_bottom_and_between(engine):
    with engine.begin() as conn:
        a = make_deal(conn, "A", position=1)
        b = make_deal(conn, "B", position=2)
        c = make_deal(conn, "C", position=3)
        positions.place(conn, c, "new", before_id=None, after_id=a)  # top
        assert column(conn) == ["C", "A", "B"]
        positions.place(conn, c, "new", before_id=b, after_id=None)  # bottom
        assert column(conn) == ["A", "B", "C"]
        positions.place(conn, c, "new", before_id=a, after_id=b)  # between
        assert column(conn) == ["A", "C", "B"]


def test_move_into_empty_column(engine):
    with engine.begin() as conn:
        a = make_deal(conn, "A", position=1)
        positions.place(conn, a, "proposal", before_id=None, after_id=None)
        assert column(conn, "proposal") == ["A"]


def test_fifty_moves_into_the_same_gap_renumber_and_keep_order(engine):
    with engine.begin() as conn:
        first = make_deal(conn, "first", position=1)
        last = make_deal(conn, "last", position=2)
        expected = ["first", "last"]
        after = last
        for i in range(50):
            card = make_deal(conn, f"c{i}", stage="qualified")
            positions.place(conn, card, "new", before_id=first, after_id=after)
            expected.insert(1, f"c{i}")
            after = card
            assert column(conn) == expected
        values = [r.position for r in conn.execute(select(db.deals.c.position).where(db.deals.c.stage == "new"))]
        assert len(set(values)) == len(values)
        # renumbering happened, so the gaps are whole numbers again at some point
        assert min(b - a for a, b in pairwise(sorted(values))) > 1e-6
