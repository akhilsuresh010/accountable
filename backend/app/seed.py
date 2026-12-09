"""Sample data (R-SEED-1 to R-SEED-7), also run by `npm run seed` (R-RUN-4).

Every date is worked out from today, so the data always looks current. Apart
from that, the seed is deterministic: the same day gives the same data.
Names, companies, emails and websites are made up, on example.com domains.
"""

from __future__ import annotations

import random
from datetime import date, datetime, time, timedelta
from itertools import pairwise

from sqlalchemy import delete, insert
from sqlalchemy.engine import Connection

from . import db, migrations, rules

SAMPLE_AUTHOR = {
    "created_by_id": None,
    "created_by_name": "Sample data",
    "updated_by_id": None,
    "updated_by_name": "Sample data",
}
SAMPLE_STAGE_AUTHOR = {
    "changed_by_id": None,
    "changed_by_name": "Sample data",
}

# name, industry, slug
ORGS = [
    ("Brightline Logistics", "Logistics", "brightline-logistics"),
    ("Copperfield Haulage", "Transport", "copperfield-haulage"),
    ("Marlow & Finch Legal", "Legal", "marlow-finch"),
    ("Halden Dental Group", "Healthcare", "halden-dental"),
    ("Northgate Academy", "Education", "northgate-academy"),
    ("Greenacre Energy", "Energy", "greenacre-energy"),
    ("Tallow & Wick Retail", "Retail", "tallow-wick"),
    ("Pemberton Insurance", "Insurance", "pemberton-insurance"),
    ("Juniper Street Bakery", "Food and drink", "juniper-street-bakery"),
    ("Harbourview Hotels", "Hospitality", "harbourview-hotels"),
    ("Kestrel Engineering", "Manufacturing", "kestrel-engineering"),
    ("Bluefin Analytics", "Technology", "bluefin-analytics"),
]

ORG_NOTES = {
    0: "Three warehouses in the Midlands. Buying decisions go through the operations director.",
    3: "Six clinics. Wants everything to work the same way across sites.",
    5: "Fast-growing. Budgets are set in January.",
    7: "Long legal review on every contract, so allow extra time.",
}

# name, job title, organization index (None for no organization), status
CONTACTS = [
    ("Priya Shah", "Operations Director", 0, "customer"),
    ("Leo Brandt", "IT Manager", 0, "qualified"),
    ("Nina Alvarez", "Finance Manager", 0, "lead"),
    ("Isabel Cruz", "Warehouse Manager", 0, "lead"),
    ("Dan Okafor", "Fleet Manager", 1, "customer"),
    ("Rosa Lindqvist", "Head of Procurement", 1, "qualified"),
    ("Kofi Mensah", "Transport Planner", 1, "lead"),
    ("Helen Marlow", "Managing Partner", 2, "customer"),
    ("James Finch", "Partner", 2, "lead"),
    ("Aisha Karim", "Practice Manager", 2, "lead"),
    ("Tom Reyes", "Practice Director", 3, "qualified"),
    ("Clara Novak", "Clinical Lead", 3, "lead"),
    ("Marcus Bell", "Office Manager", 3, "lead"),
    ("Grace Liu", "Head of IT", 4, "customer"),
    ("Ethan Moore", "Bursar", 4, "qualified"),
    ("Sofia Russo", "Deputy Head", 4, "lead"),
    ("Owen Hart", "Chief Operating Officer", 5, "customer"),
    ("Ingrid Solberg", "Project Engineer", 5, "qualified"),
    ("Ravi Menon", "Procurement Lead", 5, "lead"),
    ("Maya Brooks", "Head of Retail Operations", 6, "qualified"),
    ("Ben Carter", "Store Systems Lead", 6, "lead"),
    ("Hana Sato", "Marketing Manager", 6, "lead"),
    ("Ali Hassan", "Claims Director", 7, "qualified"),
    ("Fiona Walsh", "Chief Information Officer", 7, "customer"),
    ("George Adeyemi", "Risk Analyst", 7, "lead"),
    ("Sam Patel", "Owner", 8, "customer"),
    ("Lucy Evans", "Shop Manager", 8, "lead"),
    ("Daniel Kim", "General Manager", 9, "qualified"),
    ("Olivia Grant", "Revenue Manager", 9, "lead"),
    ("Mateo Silva", "IT Coordinator", 9, "lead"),
    ("Erik Johansson", "Plant Manager", 10, "customer"),
    ("Amara Obi", "Quality Lead", 10, "qualified"),
    ("Will Turner", "Buyer", 10, "lead"),
    ("Zara Ahmed", "Chief Technology Officer", 11, "qualified"),
    ("Noah Fischer", "Data Lead", 11, "lead"),
    ("Chloe Martin", "Office Manager", 11, "lead"),
    ("Jack Doyle", "Consultant", None, "lead"),
    ("Mei Chen", "Freelance Designer", None, "lead"),
    ("Lars Petersen", "Independent Advisor", None, "qualified"),
    ("Emma Wright", "Interim Finance Director", None, "lead"),
]

# Open deals: name, org, main contact name, stage, value in dollars, close date
# (days from today), hand-set probability, stage history before the current stage
OPEN_DEALS = [
    ("Warehouse sensors pilot", 0, "Priya Shah", "new", 24000, 50, None, []),
    ("Fleet tracking rollout", 1, "Dan Okafor", "new", 48000, 89, None, []),
    ("Website rebuild", 2, "Helen Marlow", "new", 18000, -11, None, []),
    ("Guest Wi-Fi upgrade", 9, "Daniel Kim", "new", 15000, -20, None, []),
    ("Annual support renewal", 3, "Tom Reyes", "new", 12500, 66, None, []),
    ("Training workshops", 4, "Grace Liu", "new", 9500, 45, None, []),
    ("Cold storage expansion", 0, "Priya Shah", "qualified", 62000, 61, None, ["new"]),
    ("Solar install, phase 2", 5, "Owen Hart", "qualified", 56000, 99, None, ["new"]),
    ("Inventory system", 6, "Maya Brooks", "qualified", 41500, -6, None, ["new"]),
    ("Patient portal", 3, "Tom Reyes", "qualified", 35000, 17, None, ["new"]),
    ("Data migration", 7, "Ali Hassan", "qualified", 20000, 38, None, ["new", "qualified", "proposal"]),
    ("Kitchen equipment lease", 8, None, "qualified", 22000, 55, None, ["new"]),
    ("ERP integration", 1, "Dan Okafor", "proposal", 88000, 19, 60, ["new", "qualified"]),
    ("Managed IT contract", 2, "Helen Marlow", "proposal", 54000, 42, None, ["new", "qualified"]),
    ("Clinic network refresh", 3, "Tom Reyes", "proposal", 46000, -3, None, ["new", "qualified"]),
    ("Campus Wi-Fi", 4, "Grace Liu", "proposal", 42000, 75, None, ["new", "qualified"]),
    ("Claims dashboard", 7, "Ali Hassan", "proposal", 38000, 30, None, ["new", "qualified"]),
    ("Three-year platform license", 5, "Owen Hart", "negotiation", 96000, 14, None, ["new", "qualified", "proposal"]),
    ("Route optimization", 0, "Priya Shah", "negotiation", 72000, 9, None, ["new", "qualified", "proposal"]),
    ("Store analytics", 6, "Maya Brooks", "negotiation", 35000, 21, None, ["new", "qualified", "proposal"]),
    ("Security audit", 7, "Ali Hassan", "negotiation", 28000, -13, None, ["new", "qualified", "proposal"]),
]

# Closed deals: name, org, main contact name, stage, value in dollars,
# months before this one (0 is this month), stage history before the current stage
CLOSED_DEALS = [
    ("Backup service", 4, "Grace Liu", "won", 14000, 0, ["new", "qualified", "proposal", "negotiation"]),
    ("Payroll setup", 8, "Sam Patel", "won", 17000, 0, ["new", "qualified", "proposal"]),
    ("Fleet telematics", 1, "Dan Okafor", "won", 52000, 1, ["new", "qualified", "proposal", "negotiation"]),
    ("Annual license", 5, "Owen Hart", "won", 36000, 1, ["new", "qualified", "negotiation"]),
    ("Office move IT", 2, "James Finch", "lost", 22000, 1, ["new", "qualified", "proposal"]),
    ("Policy portal", 7, "Fiona Walsh", "won", 64000, 2, ["new", "qualified", "proposal", "negotiation"]),
    ("Loyalty app", 6, "Ben Carter", "lost", 30000, 2, ["new", "qualified"]),
    ("Production line sensors", 10, "Erik Johansson", "won", 78000, 3, ["new", "qualified", "proposal", "negotiation"]),
    ("Office network", 2, "Helen Marlow", "won", 21000, 4, ["new", "qualified", "proposal"]),
    ("Booking engine", 9, "Olivia Grant", "lost", 41000, 4, ["new", "qualified", "proposal", "negotiation"]),
    ("Dispatch software", 0, "Priya Shah", "won", 45000, 5, ["new", "qualified", "proposal", "negotiation"]),
    ("Wind farm monitoring", 5, "Owen Hart", "won", 92000, 6, ["new", "qualified", "proposal", "negotiation"]),
    ("Data warehouse", 11, "Zara Ahmed", "lost", 58000, 6, ["new", "qualified", "proposal"]),
    ("Student laptops", 4, "Grace Liu", "won", 38000, 7, ["new", "qualified", "proposal"]),
    ("Depot Wi-Fi", 1, "Dan Okafor", "won", 19500, 9, ["new", "qualified", "proposal", "negotiation"]),
    ("Staff scheduling", 3, "Clara Novak", "lost", 16000, 9, ["new", "qualified"]),
    ("Bakery ordering app", 8, "Sam Patel", "won", 12000, 10, ["new", "qualified", "proposal"]),
    ("Warehouse scanners", 0, "Priya Shah", "won", 33000, 11, ["new", "qualified", "proposal", "negotiation"]),
]

# Follow-ups, so the dashboard has tasks in every state (R-SEED-5):
# type, description, deal or contact name, kind, occurred (days from today),
# follow-up (days from today), done
FOLLOW_UPS = [
    ("email", "Send revised quote", "Security audit", "deal", -8, -5, False),
    ("call", "Call about budget sign-off", "Inventory system", "deal", -7, -4, False),
    ("email", "Ask for an intro to the finance team", "Nina Alvarez", "contact", -6, -2, False),
    ("email", "Chase signed contract", "Route optimization", "deal", -3, -1, False),
    ("call", "Follow up on the demo", "Patient portal", "deal", -4, 0, False),
    ("email", "Send case studies", "Campus Wi-Fi", "deal", -3, 0, False),
    ("call", "Book a site visit", "Rosa Lindqvist", "contact", -2, 3, False),
    ("email", "Share pricing for phase 2", "Solar install, phase 2", "deal", -1, 6, False),
    ("call", "Check in after their board meeting", "Three-year platform license", "deal", -2, 9, False),
    ("note", "Introduce the support team", "Zara Ahmed", "contact", -5, 12, False),
    ("call", "Talk about the renewal", "Erik Johansson", "contact", -10, 30, False),
    ("email", "Send onboarding pack", "Backup service", "deal", -10, -6, True),
    ("call", "Confirm delivery dates", "Payroll setup", "deal", -9, -3, True),
    ("call", "Agree the scope of the trial", "Kofi Mensah", "contact", -20, -15, True),
    ("email", "Send the draft contract", "Fleet telematics", "deal", -50, -45, True),
]

NOTES = [
    "Budget confirmed for next quarter",
    "Decision maker is the finance director",
    "Wants a phased rollout, starting with one site",
    "Comparing us with two other suppliers",
    "Asked for references from similar customers",
    "Prefers calls on Tuesday mornings",
    "Legal review usually takes about two weeks",
    "Interested in the annual support plan",
]
CALLS = [
    "Intro call, went through their current setup",
    "Discussed timeline and next steps",
    "Walked through the proposal line by line",
    "Call about pricing options",
    "Checked in on how the pilot is going",
    "Answered questions about onboarding",
    "Agreed final terms",
]
EMAILS = [
    "Sent the product overview",
    "Sent the revised proposal",
    "Shared the pricing sheet",
    "Sent notes from our meeting",
    "Sent two case studies",
    "Followed up after the demo",
    "Sent the draft contract",
]
TEXTS = {"note": NOTES, "call": CALLS, "email": EMAILS}


def _first_of_month(d: date, months_back: int) -> date:
    month_index = d.year * 12 + (d.month - 1) - months_back
    return date(month_index // 12, month_index % 12 + 1, 1)


def _at(d: date, hour: int, minute: int = 0) -> datetime:
    return datetime.combine(d, time(hour, minute))


def _email(name: str, domain: str) -> str:
    first, last = name.lower().split(" ", 1)
    return f"{first}.{last.replace(' ', '')}@{domain}"


def _spread(start: date, end: date, steps: int) -> list[date]:
    """`steps` dates from just after `start` up to `end`, evenly spaced."""
    span = max((end - start).days, steps)
    return [start + timedelta(days=round(span * (i + 1) / steps)) for i in range(steps)]


def _insert_id(conn: Connection, stmt) -> int:
    pk = conn.execute(stmt).inserted_primary_key
    assert pk is not None
    return int(pk[0])


def _clear_tables(conn: Connection) -> None:
    for table in (db.stage_changes, db.activities, db.deals, db.contacts, db.organizations):
        conn.execute(delete(table))


def seed() -> None:
    """Delete all data and load the sample data."""
    today = rules.today()
    rng = random.Random(2026)
    engine = db.get_engine()
    migrations.migrate(engine)

    with engine.begin() as conn:
        _clear_tables(conn)
        org_ids: list[int] = []
        for i, (name, industry, slug) in enumerate(ORGS):
            t = _at(today - timedelta(days=400 - i * 7), 9)
            org_ids.append(
                _insert_id(
                    conn,
                    insert(db.organizations).values(
                        name=name,
                        industry=industry,
                        website=f"https://www.{slug}.example.com",
                        notes=ORG_NOTES.get(i),
                        created_at=t,
                        updated_at=t,
                        **SAMPLE_AUTHOR,
                    ),
                )
            )

        contact_ids: dict[str, int] = {}
        for i, (name, job, org, status) in enumerate(CONTACTS):
            domain = f"{ORGS[org][2]}.example.com" if org is not None else "mail.example.com"
            t = _at(today - timedelta(days=380 - i * 5), 10)
            contact_ids[name] = _insert_id(
                conn,
                insert(db.contacts).values(
                    name=name,
                    job_title=job,
                    status=status,
                    email=_email(name, domain),
                    phone=None if i % 7 == 3 else f"+1 555 01{i:02d}",
                    organization_id=org_ids[org] if org is not None else None,
                    created_at=t,
                    updated_at=t,
                    **SAMPLE_AUTHOR,
                ),
            )

        positions: dict[str, float] = {}
        deal_ids: dict[str, int] = {}
        deal_spans: dict[str, tuple[date, date]] = {}

        def add_deal(name, org, contact, stage, dollars, close, probability, history, created, changed):
            positions[stage] = positions.get(stage, 0.0) + 1.0
            t = _at(created, 9)
            deal_id = _insert_id(
                conn,
                insert(db.deals).values(
                    name=name,
                    organization_id=org_ids[org],
                    main_contact_id=contact_ids[contact] if contact else None,
                    stage=stage,
                    value_cents=dollars * 100,
                    probability=rules.default_probability(stage) if probability is None else probability,
                    close_date=close,
                    position=positions[stage],
                    created_at=t,
                    updated_at=t,
                    **SAMPLE_AUTHOR,
                ),
            )
            path = history + [stage]
            for k, (src, dst) in enumerate(pairwise(path)):
                conn.execute(
                    insert(db.stage_changes).values(
                        deal_id=deal_id,
                        from_stage=src,
                        to_stage=dst,
                        changed_at=_at(changed[k], 8 + (k * 3) % 9, 10 + k * 7),
                        **SAMPLE_STAGE_AUTHOR,
                    )
                )
            deal_ids[name] = deal_id
            deal_spans[name] = (created, min(close or today, today))

        for i, (name, org, contact, stage, dollars, close_in, prob, history) in enumerate(OPEN_DEALS):
            created = today - timedelta(days=25 + (i * 11) % 100)
            last_move = today - timedelta(days=1 + i % 6)
            changed = _spread(created, last_move, len(history))
            add_deal(
                name, org, contact, stage, dollars, today + timedelta(days=close_in), prob, history, created, changed
            )

        for i, (name, org, contact, stage, dollars, months_back, history) in enumerate(CLOSED_DEALS):
            if months_back == 0:
                close = today
            else:
                close = _first_of_month(today, months_back) + timedelta(days=(3 + i * 5) % 25)
            created = close - timedelta(days=40 + (i * 13) % 60)
            changed = _spread(created, close, len(history))
            changed[-1] = close
            add_deal(name, org, contact, stage, dollars, close, None, history, created, changed)

        def add_activity(kind, text, occurred, *, deal=None, contact=None, follow_up=None, done=False):
            conn.execute(
                insert(db.activities).values(
                    type=kind,
                    description=text,
                    occurred_at=occurred,
                    deal_id=deal_ids[deal] if deal else None,
                    contact_id=contact_ids[contact] if contact else None,
                    follow_up_date=follow_up,
                    done=done,
                    created_at=occurred,
                    updated_at=occurred,
                    **SAMPLE_AUTHOR,
                )
            )

        def random_time(start: date, end: date) -> datetime:
            day = start + timedelta(days=rng.randint(0, max((end - start).days, 0)))
            return _at(day, rng.randint(9, 16), rng.choice((0, 15, 30, 45)))

        for i, name in enumerate(list(deal_ids)):
            start, end = deal_spans[name]
            for _ in range(1 + i % 3):
                kind = rng.choice(("note", "call", "email"))
                add_activity(kind, rng.choice(TEXTS[kind]), random_time(start, end), deal=name)

        for i, (name, *_rest) in enumerate(CONTACTS):
            if i % 2 == 0:
                kind = rng.choice(("note", "call", "email"))
                occurred = random_time(today - timedelta(days=90), today - timedelta(days=1))
                add_activity(kind, rng.choice(TEXTS[kind]), occurred, contact=name)

        for k, (kind, text, target, target_kind, occurred, follow_up, done) in enumerate(FOLLOW_UPS):
            when = _at(today + timedelta(days=occurred), 9 + k % 8, 30)
            add_activity(
                kind,
                text,
                when,
                follow_up=today + timedelta(days=follow_up),
                done=done,
                **{target_kind: target},
            )


if __name__ == "__main__":
    seed()
    print(f"Loaded the sample data into {db.db_path()}")
