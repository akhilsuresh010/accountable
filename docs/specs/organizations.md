# Organizations

## Requirements

### Records and fields

| ID | Requirement |
|----|-------------|
| R-DATA-1 | **Organization**: name (required), website, industry, notes. |

### Deleting

| ID | Requirement |
|----|-------------|
| R-DEL-3 | Deleting an organization keeps its contacts and deals, and clears their organization. |

### Organizations table

Columns:

- **Organizations**: Name, Industry, Website, Contacts (count), Open deals (count), Open value.

(Shared table behaviors are in [design.md](design.md).)

### Record page

| ID | Requirement |
|----|-------------|
| R-REC-1 | **Organization page**: its details, its contacts and its deals, each linked to its own page, plus buttons to add linked contacts or deals. |

Layout:

- Organization shows Contacts and Deals tables (with "Add contact" / "Add deal"). (Shared record page layout is in [design.md](design.md).)

## Database

| Table | Columns |
|-------|---------|
| `organizations` | `id`, `name`, `website`, `industry`, `notes`, `created_at`, `updated_at` |

## API

| Method and path | What it does |
|-----------------|--------------|
| `GET /organizations` | All organizations, with contact count, open deal count and open value |
| `POST /organizations`, `GET/PUT/DELETE /organizations/{id}` | Create, read, update, delete |
| `GET /organizations/{id}/related` | Its contacts and deals |
