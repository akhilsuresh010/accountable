"""Deleting through the API and the delete-impact counts (R-DEL-2 to R-DEL-6)."""

import pytest

from . import factory as f


@pytest.fixture
def world(engine):
    """An organization with 2 contacts and 3 deals; contact 1 is main contact on 2 deals."""
    with engine.begin() as conn:
        o = f.org(conn, name="Northwind")
        c1 = f.contact(conn, name="Ann", organization_id=o)
        c2 = f.contact(conn, name="Bob", organization_id=o)
        d1 = f.deal(conn, name="D1", organization_id=o, main_contact_id=c1)
        d2 = f.deal(conn, name="D2", organization_id=o, main_contact_id=c1, position=2)
        d3 = f.deal(conn, name="D3", organization_id=o, position=3)
        f.activity(conn, contact_id=c1)
        f.activity(conn, contact_id=c1)
        f.activity(conn, contact_id=c1)
        f.activity(conn, deal_id=d1)
        f.activity(conn, deal_id=d1)
        f.stage_change(conn, d1, "new", "qualified")
        f.stage_change(conn, d1, "qualified", "new")
        f.stage_change(conn, d1, "new", "proposal")
    return dict(o=o, c1=c1, c2=c2, d1=d1, d2=d2, d3=d3)


def test_organization_delete_impact_and_delete(client, world):  # R-DEL-2, R-DEL-3
    impact = client.get(f"/api/organizations/{world['o']}/delete-impact").json()
    assert impact == {"name": "Northwind", "contacts": 2, "deals": 3}
    assert client.delete(f"/api/organizations/{world['o']}").status_code == 204
    contacts = client.get("/api/contacts").json()
    deals = client.get("/api/deals").json()
    assert len(contacts) == impact["contacts"] and all(c["organization_id"] is None for c in contacts)
    assert len(deals) == impact["deals"] and all(d["organization_id"] is None for d in deals)


def test_contact_delete_impact_and_delete(client, world):  # R-DEL-2, R-DEL-4
    impact = client.get(f"/api/contacts/{world['c1']}/delete-impact").json()
    assert impact == {"name": "Ann", "activities": 3, "deals": 2}
    assert client.delete(f"/api/contacts/{world['c1']}").status_code == 204
    deals = {d["name"]: d for d in client.get("/api/deals").json()}
    assert deals["D1"]["main_contact_id"] is None and deals["D2"]["main_contact_id"] is None
    timeline = client.get(f"/api/deals/{world['d1']}/timeline").json()
    assert sum(1 for e in timeline if e["kind"] == "activity") == 2  # the deal's activities are kept


def test_deal_delete_impact_and_delete(client, world):  # R-DEL-2, R-DEL-5
    impact = client.get(f"/api/deals/{world['d1']}/delete-impact").json()
    assert impact == {"name": "D1", "activities": 2, "stage_changes": 3}
    assert client.delete(f"/api/deals/{world['d1']}").status_code == 204
    assert client.get(f"/api/deals/{world['d1']}").status_code == 404
    assert client.get(f"/api/deals/{world['d1']}/timeline").status_code == 404
    assert all(e.get("deal_id") != world["d1"] for e in client.get("/api/dashboard").json()["recent"])


def test_activity_delete_deletes_only_it(client, world):  # R-DEL-6
    timeline = client.get(f"/api/contacts/{world['c1']}/timeline").json()
    first = next(e for e in timeline if e["kind"] == "activity")
    assert client.delete(f"/api/activities/{first['id']}").status_code == 204
    after = client.get(f"/api/contacts/{world['c1']}/timeline").json()
    assert len(after) == len(timeline) - 1
    assert client.get(f"/api/contacts/{world['c1']}").status_code == 200
