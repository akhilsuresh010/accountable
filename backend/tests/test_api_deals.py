"""Deal rules through the API: R-DATA-5, R-DATA-7, R-DATA-8, R-PIPE-3, R-PIPE-4, R-PIPE-6, R-TBL-8."""

from datetime import date, timedelta

from sqlalchemy import select

from app import db

TODAY = date(2026, 12, 1)


def new_deal(client, **kw):
    body = {"name": "Deal", "stage": "new", "value_cents": 100_000, **kw}
    r = client.post("/api/deals", json=body)
    assert r.status_code == 201, r.text
    return r.json()


def put(client, deal, **changes):
    keys = ("name", "organization_id", "main_contact_id", "stage", "value_cents", "probability", "close_date")
    body = {k: deal[k] for k in keys}
    r = client.put(f"/api/deals/{deal['id']}", json={**body, **changes})
    assert r.status_code == 200, r.text
    return r.json()


def stage_changes(engine, deal_id):
    with engine.connect() as conn:
        stmt = select(db.stage_changes).where(db.stage_changes.c.deal_id == deal_id).order_by(db.stage_changes.c.id)
        return [(r.from_stage, r.to_stage) for r in conn.execute(stmt)]


def test_new_deal_takes_stage_probability_unless_given(client):  # R-DATA-7
    assert new_deal(client, stage="proposal")["probability"] == 50
    assert new_deal(client, stage="proposal", probability=65)["probability"] == 65
    assert new_deal(client, stage="proposal", probability=None)["probability"] == 50


def test_stage_change_replaces_hand_set_probability(client):  # R-DATA-7
    deal = new_deal(client, stage="proposal", probability=65)
    assert put(client, deal, stage="negotiation")["probability"] == 75


def test_same_stage_keeps_hand_set_probability(client):  # R-DATA-7
    deal = new_deal(client, stage="proposal")
    deal = put(client, deal, probability=65)
    assert deal["probability"] == 65
    assert put(client, deal, name="Renamed")["probability"] == 65


def test_move_takes_new_stage_probability(client):  # R-DATA-7, R-PIPE-3
    deal = new_deal(client, stage="proposal", probability=65)
    r = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "negotiation", "before_id": None, "after_id": None})
    assert r.json()["probability"] == 75


def test_closing_sets_close_date(client):  # R-DATA-8
    past = (TODAY - timedelta(days=3)).isoformat()
    future = (TODAY + timedelta(days=30)).isoformat()
    assert put(client, new_deal(client), stage="won")["close_date"] == TODAY.isoformat()
    assert put(client, new_deal(client, close_date=future), stage="lost")["close_date"] == TODAY.isoformat()
    assert put(client, new_deal(client, close_date=past), stage="won")["close_date"] == past
    moved = client.post(f"/api/deals/{new_deal(client, close_date=future)['id']}/move", json={"stage": "won"}).json()
    assert moved["close_date"] == TODAY.isoformat()
    assert new_deal(client, stage="won", close_date=future)["close_date"] == TODAY.isoformat()


def test_close_date_can_be_edited_after_closing(client):  # R-DATA-8
    deal = put(client, new_deal(client), stage="won")
    later = (TODAY + timedelta(days=5)).isoformat()
    assert put(client, deal, close_date=later)["close_date"] == later


def test_stage_change_through_edit_writes_one_entry(client, engine):  # R-DATA-5
    deal = new_deal(client)
    deal = put(client, deal, stage="qualified")
    put(client, deal, name="Renamed")
    assert stage_changes(engine, deal["id"]) == [("new", "qualified")]


def test_move_between_columns_writes_one_entry(client, engine):  # R-PIPE-3
    deal = new_deal(client)
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "proposal", "before_id": None, "after_id": None})
    assert stage_changes(engine, deal["id"]) == [("new", "proposal")]


def test_move_within_column_writes_none_and_keeps_place(client, engine):  # R-PIPE-4
    a = new_deal(client, name="A")
    b = new_deal(client, name="B")
    c = new_deal(client, name="C")

    # new deals go on top, so the column is C, B, A
    def order():
        new_deals = (d for d in client.get("/api/deals").json() if d["stage"] == "new")
        return [d["name"] for d in sorted(new_deals, key=lambda d: d["position"])]

    assert order() == ["C", "B", "A"]
    r = client.post(f"/api/deals/{c['id']}/move", json={"stage": "new", "before_id": b["id"], "after_id": a["id"]})
    assert r.status_code == 200
    assert order() == ["B", "C", "A"]
    client.post(f"/api/deals/{a['id']}/move", json={"stage": "new", "before_id": None, "after_id": b["id"]})
    assert order() == ["A", "B", "C"]
    for d in (a, b, c):
        assert stage_changes(engine, d["id"]) == []


def test_move_refuses_unknown_deal_or_stage(client):  # R-PIPE-3, R-PIPE-6
    deal = new_deal(client)
    assert client.post("/api/deals/999/move", json={"stage": "new"}).status_code == 404
    r = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "closed"})
    assert r.status_code == 422 and r.json()["field"] == "stage"
    r = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "new", "before_id": 999})
    assert r.status_code == 422 and r.json()["field"] == "before_id"


def test_move_response_matches_stored_deal(client):  # R-PIPE-6
    deal = new_deal(client)
    moved = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "negotiation"}).json()
    assert moved == client.get(f"/api/deals/{deal['id']}").json()
    assert moved["stage"] == "negotiation"


def test_list_has_names_expected_value_and_late(client):  # R-TBL-8
    o = client.post("/api/organizations", json={"name": "Acme"}).json()
    c = client.post("/api/contacts", json={"name": "Pat Lee", "organization_id": o["id"]}).json()
    yesterday = (TODAY - timedelta(days=1)).isoformat()
    new_deal(
        client,
        name="Late one",
        stage="proposal",
        value_cents=100_050,
        close_date=yesterday,
        organization_id=o["id"],
        main_contact_id=c["id"],
    )
    new_deal(client, name="Closed late", stage="won", close_date=yesterday)
    new_deal(client, name="On time", close_date=TODAY.isoformat())
    deals = {d["name"]: d for d in client.get("/api/deals").json()}
    late = deals["Late one"]
    assert late["is_late"] is True
    assert late["organization_name"] == "Acme" and late["main_contact_name"] == "Pat Lee"
    assert late["expected_value_cents"] == 50_025
    assert deals["Closed late"]["is_late"] is False
    assert deals["On time"]["is_late"] is False


def test_new_deal_goes_on_top_of_its_column(client):  # R-PIPE-7
    first = new_deal(client, stage="proposal")
    second = new_deal(client, stage="proposal")
    assert second["position"] < first["position"]


def test_stage_change_through_edit_moves_card_to_top_of_new_column(client):
    top = new_deal(client, stage="proposal")
    deal = put(client, new_deal(client), stage="proposal")
    assert deal["position"] < top["position"]
