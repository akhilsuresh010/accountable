# Deals

## Requirements

### Records and fields

| ID | Requirement |
|----|-------------|
| R-DATA-3 | **Deal**: name (required), organization (optional), main contact (optional), stage (required), value in US dollars (required, 0 or more, whole cents), probability of close (0–100), close date (optional), and its place in its pipeline column. |
| R-DATA-5 | **Stage change**: a system entry with the deal, the stage it moved from, the stage it moved to and when. Stage changes are written by the app, not by the user, and can't be edited or deleted. |
| R-DATA-6 | Stages, in order: New, Qualified, Proposal, Negotiation, Won, Lost. Won and Lost are closed; the rest are open. The stages can't be changed. |
| R-DATA-7 | Each stage has a usual probability: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A new deal takes its stage's probability unless one is entered. When a deal changes stage, it takes the new stage's probability, replacing any probability set by hand unless a new probability is entered in the same edit. |
| R-DATA-8 | When a deal moves to Won or Lost and has no close date, or its close date is in the future, the close date becomes today. The user can still edit it afterwards. |

### Deleting

| ID | Requirement |
|----|-------------|
| R-DEL-5 | Deleting a deal deletes its activities and its stage changes. |

### Deals table

| ID | Requirement |
|----|-------------|
| R-TBL-8 | Deals that are open and past their close date are marked "Late" in the Deals table. |

Columns:

- **Deals**: Name, Organization, Main contact, Stage, Value, Probability, Close date.

(Shared table behaviors are in [design.md](design.md).)

### Record page

| ID | Requirement |
|----|-------------|
| R-REC-3 | **Deal page**: its details (including who added and last changed it), links to its organization and main contact, and its timeline. |

Layout:

- Deal shows Timeline (with entry authors) and Organization + Main contact sidebar, with attribution in the header facts. (Shared record page layout and timeline behavior are in [auth.md](auth.md), [design.md](design.md), and [activities.md](activities.md).)

## Database

| Table | Columns |
|-------|---------|
| `deals` | `id`, `name`, `organization_id` → organizations (SET NULL), `main_contact_id` → contacts (SET NULL), `stage`, `value_cents` (integer), `probability` (integer 0–100), `close_date`, `position` (real), `created_by_id`, `created_by_name`, `updated_by_id`, `updated_by_name`, `created_at`, `updated_at` |
| `stage_changes` | `id`, `deal_id` → deals (CASCADE), `from_stage`, `to_stage`, `changed_by_id`, `changed_by_name`, `changed_at` |

- Money is stored as whole cents to avoid rounding errors.
- Stages are stored as lowercase text with a check constraint.
- Indexes on every foreign key, on `deals.stage`, and `(deals.stage, deals.position)`.

## API

| Method and path | What it does |
|-----------------|--------------|
| `GET /deals` | All deals, with organization and contact names, expected value and `is_late` |
| `POST /deals`, `GET/PUT/DELETE /deals/{id}` | Create, read, update, delete (stamps attribution from verified token); a stage change through PUT follows R-DATA-7, R-DATA-8 and writes a stage change |
| `GET /deals/{id}/timeline` | Its activities and stage changes, including who added each entry |

(For `POST /deals/{id}/move`, see [pipeline.md](pipeline.md).)
