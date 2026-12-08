# Activities and Follow-ups

## Requirements

### Records and fields

| ID | Requirement |
|----|-------------|
| R-DATA-4 | **Activity**: type (required: `note`, `call` or `email`), description (required), date it happened (required, defaulting to today), the contact or the deal it relates to (exactly one of them), follow-up date (optional), done (defaults to no). |

(For stage changes, see R-DATA-5 in [deals.md](deals.md).)

### Deleting

| ID | Requirement |
|----|-------------|
| R-DEL-6 | Deleting an activity deletes only that activity. |

### Timelines

| ID | Requirement |
|----|-------------|
| R-REC-4 | A timeline lists entries newest first, showing who added each entry. A contact's timeline holds the activities logged on the contact, plus the activities and stage changes of the deals where they are the main contact, each labelled with the deal's name. A deal's timeline holds its activities and stage changes. |
| R-REC-5 | From a contact or deal page you can log an activity, and edit or delete any activity in its timeline. Editing an activity keeps its original time of day when the date is unchanged (and preserves its time of day if moved to another date). |

### Activities and follow-ups

| ID | Requirement |
|----|-------------|
| R-ACT-1 | The activity form has type, description, date, an optional follow-up date, and "Done" (only shown when there's a follow-up date). |
| R-ACT-2 | An activity with a follow-up date that isn't done is a **task**. It is **overdue** when the follow-up date is before today, **due today** when it is today, and **upcoming** otherwise. |
| R-ACT-3 | A task can be marked done from the dashboard and from any timeline with one click. It then leaves the dashboard's task list. |
| R-ACT-4 | Each deal stage change appears in the deal's timeline, the main contact's timeline and the dashboard's recent activity as "Moved from Proposal to Negotiation". |

## Design

- Timeline groups entries by day newest first, shows activity edit/delete dropdown menus, author attribution (`created_by_name` / `changed_by_name`) in `--muted` metadata, quiet stage-change rows with badges, and follow-up chips with "Mark done" / "Reopen".

## Database

| Table | Columns |
|-------|---------|
| `activities` | `id`, `type`, `description`, `occurred_at`, `contact_id` → contacts (CASCADE), `deal_id` → deals (CASCADE), `follow_up_date`, `done`, `created_by_id`, `created_by_name`, `updated_by_id`, `updated_by_name`, `created_at`, `updated_at`; a check that exactly one of `contact_id` and `deal_id` is set |

- Indexes on every foreign key and `activities.follow_up_date`.

## API

| Method and path | What it does |
|-----------------|--------------|
| `POST /activities`, `GET/PUT/DELETE /activities/{id}` | Create, read, update, delete (stamps attribution from verified token) |
| `POST /activities/{id}/done` | Marks a task done (body `{done: true/false}`) (stamps `updated_by_*` from verified token) |
