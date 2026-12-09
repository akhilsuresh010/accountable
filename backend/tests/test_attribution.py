"""Record and timeline attribution tests (R-AUTH-3, R-AUTH-7)."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

from .conftest import auth_headers

ALEX = auth_headers("user-alex", "alex@example.com", "Alex Rivera")
PRIYA = auth_headers("user-priya", "priya@example.com", "Priya Shah")


def test_attribution_stamped_from_token_and_ignores_spoofing(engine):
    with TestClient(app) as c:
        org = c.post(
            "/api/organizations",
            headers=ALEX,
            json={
                "name": "Northwind",
                "created_by_id": "spoofed",
                "created_by_name": "Evil Spoofer",
                "updated_by_name": "Evil Spoofer",
            },
        )
        assert org.status_code == 201
        org_body = org.json()
        assert org_body["created_by_id"] == "user-alex"
        assert org_body["created_by_name"] == "Alex Rivera"
        assert org_body["updated_by_id"] == "user-alex"
        assert org_body["updated_by_name"] == "Alex Rivera"

        org_updated = c.put(
            f"/api/organizations/{org_body['id']}",
            headers=PRIYA,
            json={"name": "Northwind Updated", "created_by_name": "Spoofer"},
        )
        assert org_updated.status_code == 200
        assert org_updated.json()["created_by_name"] == "Alex Rivera"
        assert org_updated.json()["updated_by_id"] == "user-priya"
        assert org_updated.json()["updated_by_name"] == "Priya Shah"

        contact = c.post(
            "/api/contacts",
            headers=ALEX,
            json={"name": "Sam Lee", "organization_id": org_body["id"], "status": "lead"},
        )
        assert contact.status_code == 201
        assert contact.json()["created_by_name"] == "Alex Rivera"
        contact_updated = c.put(
            f"/api/contacts/{contact.json()['id']}",
            headers=PRIYA,
            json={"name": "Sam Lee", "organization_id": org_body["id"], "status": "qualified"},
        )
        assert contact_updated.json()["created_by_name"] == "Alex Rivera"
        assert contact_updated.json()["updated_by_name"] == "Priya Shah"

        deal = c.post(
            "/api/deals",
            headers=ALEX,
            json={
                "name": "Pilot deal",
                "organization_id": org_body["id"],
                "main_contact_id": contact.json()["id"],
                "stage": "new",
                "value_cents": 50000,
            },
        )
        assert deal.status_code == 201
        deal_id = deal.json()["id"]
        assert deal.json()["created_by_name"] == "Alex Rivera"

        moved = c.post(
            f"/api/deals/{deal_id}/move",
            headers=PRIYA,
            json={"stage": "proposal", "before_id": None, "after_id": None},
        )
        assert moved.status_code == 200
        assert moved.json()["created_by_name"] == "Alex Rivera"
        assert moved.json()["updated_by_name"] == "Priya Shah"

        activity = c.post(
            "/api/activities",
            headers=ALEX,
            json={"type": "call", "description": "Initial call", "deal_id": deal_id, "follow_up_date": "2026-12-10"},
        )
        assert activity.status_code == 201
        act_id = activity.json()["id"]
        assert activity.json()["created_by_name"] == "Alex Rivera"
        assert activity.json()["author_name"] == "Alex Rivera"

        done = c.post(f"/api/activities/{act_id}/done", headers=PRIYA, json={"done": True})
        assert done.status_code == 200
        assert done.json()["created_by_name"] == "Alex Rivera"
        assert done.json()["updated_by_name"] == "Priya Shah"

        tl = c.get(f"/api/deals/{deal_id}/timeline", headers=ALEX).json()
        kinds = {entry["kind"]: entry for entry in tl}
        assert kinds["stage_change"]["changed_by_name"] == "Priya Shah"
        assert kinds["stage_change"]["author_name"] == "Priya Shah"
        assert kinds["activity"]["author_name"] == "Alex Rivera"

        dash = c.get("/api/dashboard", headers=ALEX).json()
        assert len(dash["recent"]) == 2
        assert {e["author_name"] for e in dash["recent"]} == {"Alex Rivera", "Priya Shah"}
