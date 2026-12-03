"""R-DATA-1 to R-DATA-4, R-DATA-9: the API checks the same rules as the forms."""

import pytest

from . import factory as f


@pytest.fixture
def ids(engine):
    with engine.begin() as conn:
        return {"contact": f.contact(conn), "deal": f.deal(conn)}


ORG = {"name": "Acme", "website": "https://acme.example.com", "industry": "Retail", "notes": ""}
CONTACT = {
    "name": "Pat Lee",
    "email": "pat@acme.example.com",
    "phone": "",
    "job_title": "",
    "organization_id": None,
    "status": "lead",
}
DEAL = {
    "name": "Big deal",
    "stage": "new",
    "value_cents": 100000,
    "organization_id": None,
    "main_contact_id": None,
    "close_date": None,
}


@pytest.mark.parametrize(
    "path, body, field",
    [
        ("/api/organizations", {**ORG, "name": ""}, "name"),
        ("/api/organizations", {**ORG, "name": "   "}, "name"),
        ("/api/organizations", {k: v for k, v in ORG.items() if k != "name"}, "name"),
        ("/api/organizations", {**ORG, "website": "not a website"}, "website"),
        ("/api/contacts", {**CONTACT, "name": ""}, "name"),
        ("/api/contacts", {**CONTACT, "email": "pat@"}, "email"),
        ("/api/contacts", {**CONTACT, "email": "pat.example.com"}, "email"),
        ("/api/contacts", {**CONTACT, "status": "vip"}, "status"),
        ("/api/contacts", {**CONTACT, "organization_id": 999}, "organization_id"),
        ("/api/deals", {**DEAL, "name": ""}, "name"),
        ("/api/deals", {**DEAL, "value_cents": -1}, "value_cents"),
        ("/api/deals", {k: v for k, v in DEAL.items() if k != "value_cents"}, "value_cents"),
        ("/api/deals", {**DEAL, "probability": 101}, "probability"),
        ("/api/deals", {**DEAL, "probability": -1}, "probability"),
        ("/api/deals", {**DEAL, "stage": "closed"}, "stage"),
        ("/api/deals", {k: v for k, v in DEAL.items() if k != "stage"}, "stage"),
        ("/api/deals", {**DEAL, "main_contact_id": 999}, "main_contact_id"),
        ("/api/activities", {"type": "call", "description": "", "contact_id": "{contact}"}, "description"),
        ("/api/activities", {"type": "meeting", "description": "Hi", "contact_id": "{contact}"}, "type"),
        ("/api/activities", {"type": "call", "description": "Hi"}, "contact_id"),
        (
            "/api/activities",
            {"type": "call", "description": "Hi", "contact_id": "{contact}", "deal_id": "{deal}"},
            "contact_id",
        ),
        ("/api/activities", {"type": "call", "description": "Hi", "deal_id": 999}, "deal_id"),
    ],
)
def test_bad_input_returns_422_naming_the_field(client, ids, path, body, field):
    body = {k: (ids[v[1:-1]] if isinstance(v, str) and v.startswith("{") else v) for k, v in body.items()}
    r = client.post(path, json=body)
    assert r.status_code == 422, r.text
    assert r.json()["field"] == field
    assert r.json()["message"]


def test_valid_records_are_created(client, ids):  # R-DATA-1 to R-DATA-4
    o = client.post("/api/organizations", json=ORG)
    assert o.status_code == 201
    assert o.json()["name"] == "Acme" and o.json()["notes"] is None
    c = client.post("/api/contacts", json={**CONTACT, "organization_id": o.json()["id"]})
    assert c.status_code == 201 and c.json()["organization_name"] == "Acme"
    assert client.post("/api/contacts", json={"name": "No status"}).json()["status"] == "lead"
    d = client.post("/api/deals", json={**DEAL, "value_cents": 0})
    assert d.status_code == 201
    a = client.post("/api/activities", json={"type": "note", "description": "Hello", "deal_id": d.json()["id"]})
    assert a.status_code == 201
    assert a.json()["occurred_at"].startswith("2026-12-01")
    assert a.json()["done"] is False


def test_website_without_scheme_is_accepted(client):
    r = client.post("/api/organizations", json={"name": "Acme", "website": "acme.example.com"})
    assert r.status_code == 201


def test_missing_records_are_404(client):
    for path in ("/api/organizations/9", "/api/contacts/9", "/api/deals/9"):
        assert client.get(path).status_code == 404
        assert client.delete(path).status_code == 404
    assert client.delete("/api/activities/9").status_code == 404
