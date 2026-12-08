# Contacts

## Requirements

### Records and fields

| ID | Requirement |
|----|-------------|
| R-DATA-2 | **Contact**: name (required), email, phone, job title, organization (optional), status (required: `lead`, `qualified` or `customer`, defaulting to `lead`). |

### Deleting

| ID | Requirement |
|----|-------------|
| R-DEL-4 | Deleting a contact deletes the activities logged on that contact. It keeps the deals where they were the main contact, and clears their main contact. Activities logged on those deals are kept. |

### Contacts table

| ID | Requirement |
|----|-------------|
| R-TBL-7 | Contacts has a status filter: All, Lead, Qualified, Customer, with a count next to each. |

Columns:

- **Contacts**: Name, Organization, Job title, Email, Phone, Status.

(Shared table behaviors and toolbar layout are in [design.md](design.md).)

### Record page

| ID | Requirement |
|----|-------------|
| R-REC-2 | **Contact page**: their details (including who added and last changed it), a link to their organization, the deals where they are the main contact (with "Add deal"), and their timeline. |

Layout:

- Contact shows Timeline (with deal links and entry authors) and Organization + Deals sidebar, with attribution in the header facts. (Shared record page layout and timeline behavior are in [auth.md](auth.md), [design.md](design.md), and [activities.md](activities.md).)

## Database

| Table | Columns |
|-------|---------|
| `contacts` | `id`, `name`, `email`, `phone`, `job_title`, `organization_id` → organizations (ON DELETE SET NULL), `status`, `created_by_id`, `created_by_name`, `updated_by_id`, `updated_by_name`, `created_at`, `updated_at` |

- Statuses are stored as lowercase text with a check constraint.
- Index on the `organization_id` foreign key.

## API

| Method and path | What it does |
|-----------------|--------------|
| `GET /contacts` | All contacts, with organization name |
| `POST /contacts`, `GET/PUT/DELETE /contacts/{id}` | Create, read, update, delete (stamps attribution from verified token) |
| `GET /contacts/{id}/timeline` | Timeline entries as in R-REC-4 |
