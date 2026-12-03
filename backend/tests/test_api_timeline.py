"""Timelines (R-REC-4, R-ACT-4), activities and marking tasks done (R-ACT-1 to R-ACT-3), meta (R-DATA-6)."""

from datetime import datetime

from . import factory as f


def test_contact_timeline_has_own_and_deal_entries_newest_first(client, engine):  # R-REC-4, R-ACT-4
    with engine.begin() as conn:
        c = f.contact(conn, name="Ann")
        other = f.contact(conn, name="Bob")
        d = f.deal(conn, name="Big deal", main_contact_id=c)
        not_hers = f.deal(conn, name="Other deal", main_contact_id=other, position=2)
        f.activity(conn, description="own note", type="note", contact_id=c, occurred_at=datetime(2026, 11, 3, 9))
        f.activity(conn, description="deal call", deal_id=d, occurred_at=datetime(2026, 11, 5, 9))
        f.stage_change(conn, d, "new", "proposal", changed_at=datetime(2026, 11, 4, 9))
        f.activity(conn, description="not hers", deal_id=not_hers, occurred_at=datetime(2026, 11, 6, 9))
        f.activity(conn, description="for Bob", contact_id=other, occurred_at=datetime(2026, 11, 6, 9))
    entries = client.get(f"/api/contacts/{c}/timeline").json()
    assert [e["description"] for e in entries] == ["deal call", "Moved from New to Proposal", "own note"]
    assert entries[0]["deal_name"] == "Big deal" and entries[0]["deal_id"] == d
    assert entries[1]["kind"] == "stage_change"
    assert entries[1]["from_stage"] == "new" and entries[1]["to_stage"] == "proposal"
    assert entries[2]["deal_id"] is None


def test_deal_timeline(client, engine):  # R-REC-4, R-ACT-4
    with engine.begin() as conn:
        d = f.deal(conn, name="Big deal")
        f.activity(conn, description="first", deal_id=d, occurred_at=datetime(2026, 11, 3, 9))
        f.stage_change(conn, d, "new", "qualified", changed_at=datetime(2026, 11, 4, 9))
        f.activity(conn, description="second", deal_id=d, occurred_at=datetime(2026, 11, 5, 9))
    entries = client.get(f"/api/deals/{d}/timeline").json()
    assert [e["description"] for e in entries] == ["second", "Moved from New to Qualified", "first"]


def test_moving_a_deal_shows_on_timelines(client, engine):  # R-ACT-4
    with engine.begin() as conn:
        c = f.contact(conn)
        d = f.deal(conn, main_contact_id=c)
    client.post(f"/api/deals/{d}/move", json={"stage": "qualified"})
    assert client.get(f"/api/deals/{d}/timeline").json()[0]["description"] == "Moved from New to Qualified"
    assert client.get(f"/api/contacts/{c}/timeline").json()[0]["description"] == "Moved from New to Qualified"
    assert client.get("/api/dashboard").json()["recent"][0]["description"] == "Moved from New to Qualified"


def test_activity_with_follow_up_is_a_task_until_done(client, engine):  # R-ACT-1 to R-ACT-3
    with engine.begin() as conn:
        c = f.contact(conn)
    a = client.post(
        "/api/activities",
        json={
            "type": "call",
            "description": "Call back",
            "contact_id": c,
            "occurred_at": "2026-11-28",
            "follow_up_date": "2026-11-30",
        },
    ).json()
    assert a["task_status"] == "overdue"
    assert [t["id"] for t in client.get("/api/dashboard").json()["follow_ups"]["due_now"]] == [a["id"]]
    r = client.post(f"/api/activities/{a['id']}/done", json={"done": True})
    assert r.status_code == 200 and r.json()["done"] is True and r.json()["task_status"] is None
    assert client.get("/api/dashboard").json()["follow_ups"]["due_now"] == []
    entry = client.get(f"/api/contacts/{c}/timeline").json()[0]
    assert entry["done"] is True and entry["task_status"] is None
    client.post(f"/api/activities/{a['id']}/done", json={"done": False})
    assert len(client.get("/api/dashboard").json()["follow_ups"]["due_now"]) == 1


def test_edit_activity(client, engine):  # R-REC-5
    with engine.begin() as conn:
        c = f.contact(conn)
    a = client.post("/api/activities", json={"type": "call", "description": "Call", "contact_id": c}).json()
    r = client.put(f"/api/activities/{a['id']}", json={**a, "type": "email", "description": "Emailed instead"})
    assert r.status_code == 200
    assert r.json()["type"] == "email" and r.json()["description"] == "Emailed instead"


def test_done_without_follow_up_is_not_kept(client, engine):  # R-ACT-1
    with engine.begin() as conn:
        c = f.contact(conn)
    a = client.post("/api/activities", json={"type": "note", "description": "Hi", "contact_id": c, "done": True}).json()
    assert a["done"] is False


def test_meta_lists_stages_in_order(client):  # R-DATA-6
    meta = client.get("/api/meta").json()
    assert [s["key"] for s in meta["stages"]] == ["new", "qualified", "proposal", "negotiation", "won", "lost"]
    assert [s["name"] for s in meta["stages"]] == ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
    assert [s["open"] for s in meta["stages"]] == [True, True, True, True, False, False]
    assert [s["probability"] for s in meta["stages"]] == [10, 25, 50, 75, 100, 0]
    assert [s["key"] for s in meta["statuses"]] == ["lead", "qualified", "customer"]
    assert [t["key"] for t in meta["activity_types"]] == ["note", "call", "email"]
    assert meta["today"] == "2026-12-01"


def test_related_for_organization(client, engine):  # R-REC-1
    with engine.begin() as conn:
        o = f.org(conn)
        f.contact(conn, name="Ann", organization_id=o)
        f.deal(conn, name="D1", organization_id=o)
        f.contact(conn, name="Elsewhere")
    related = client.get(f"/api/organizations/{o}/related").json()
    assert [c["name"] for c in related["contacts"]] == ["Ann"]
    assert [d["name"] for d in related["deals"]] == ["D1"]


def test_organization_list_counts(client, engine):
    with engine.begin() as conn:
        o = f.org(conn)
        f.contact(conn, organization_id=o)
        f.deal(conn, organization_id=o, value_cents=1000)
        f.deal(conn, organization_id=o, value_cents=2000, stage="proposal")
        f.deal(conn, organization_id=o, value_cents=5000, stage="won")
    row = client.get("/api/organizations").json()[0]
    assert (row["contact_count"], row["open_deal_count"], row["open_value_cents"]) == (1, 2, 3000)
