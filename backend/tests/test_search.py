"""Global search endpoint tests (R-SEARCH-1)."""

from __future__ import annotations

from . import factory as f


def test_search_matches_case_insensitively_across_entities(client, engine):
    with engine.begin() as conn:
        org1 = f.org(conn, name="Brightline Logistics")
        f.org(conn, name="Other Company")
        c1 = f.contact(conn, name="Priya Bright", organization_id=org1)
        f.contact(conn, name="Dan Okafor")
        d1 = f.deal(conn, name="BRIGHT Future Pilot", organization_id=org1, main_contact_id=c1)
        f.deal(conn, name="Unrelated Deal")

    resp = client.get("/api/search", params={"q": "bRiGhT"})
    assert resp.status_code == 200
    assert resp.json() == {
        "organizations": [{"id": org1, "name": "Brightline Logistics"}],
        "contacts": [{"id": c1, "name": "Priya Bright"}],
        "deals": [{"id": d1, "name": "BRIGHT Future Pilot"}],
    }


def test_search_handles_blank_unmatched_and_ordered_results(client, engine):
    with engine.begin() as conn:
        b = f.org(conn, name="Beta North")
        a = f.org(conn, name="Alpha North")

    blank = client.get("/api/search", params={"q": "   "})
    assert blank.status_code == 200
    assert blank.json() == {"organizations": [], "contacts": [], "deals": []}

    none = client.get("/api/search", params={"q": "zzzzz"})
    assert none.status_code == 200
    assert none.json() == {"organizations": [], "contacts": [], "deals": []}

    ordered = client.get("/api/search", params={"q": "north"})
    assert ordered.status_code == 200
    assert ordered.json()["organizations"] == [
        {"id": a, "name": "Alpha North"},
        {"id": b, "name": "Beta North"},
    ]
