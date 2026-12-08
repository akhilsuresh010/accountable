# Architecture, Running and Seed Data

## Running the app

| ID | Requirement |
|----|-------------|
| R-RUN-1 | `npm run dev` starts the backend and the frontend together on Mac, Linux and Windows, and prints the URL to open. |
| R-RUN-2 | Opening that URL lands on the Dashboard. |
| R-RUN-3 | On first start, when the database file doesn't exist yet, the backend creates it and fills it with the sample data. |
| R-RUN-4 | `npm run seed` deletes all data and loads the sample data again. |
| R-RUN-5 | Every change is saved to the database at once, and is still there after a browser refresh and after a restart. |
| R-RUN-6 | The app needs no internet connection. Fonts are bundled with the frontend, not loaded from Google Fonts at runtime. |
| R-RUN-7 | `npm test` runs the frontend, backend and end-to-end tests against a database of their own, and fails if any test fails. |

## Sample data

| ID | Requirement |
|----|-------------|
| R-SEED-1 | About 12 organizations across at least 6 industries; about 40 contacts across all three statuses; about 35 deals across all six stages; about 120 activities. |
| R-SEED-2 | Won and lost deals spread over the last 12 months, so both dashboard charts have data in most months. |
| R-SEED-3 | Open deals with close dates over the next few months, and at least 4 open deals that are late. |
| R-SEED-4 | Stage changes that match each deal's history, so the funnel and timelines look real. |
| R-SEED-5 | Follow-ups that are overdue, due today and upcoming, and some that are done. |
| R-SEED-6 | Dates are relative to the day the seed runs, so the data looks current whenever it is loaded. The seed is deterministic apart from that. |
| R-SEED-7 | Names, companies, emails and websites are made up. Emails and websites use `example.com`-style domains. |

## Out of scope (current product)

- Sign-in, user accounts or multiple users.
- Automatic dark mode following the device's system setting, or mobile/phone layouts.
- AI features, or email, calendar or phone integrations.
- Currencies other than US dollars.
- Reports beyond the dashboard, tags or custom fields, customizable pipeline stages, or importing/exporting data.
- Keyboard dragging on the pipeline, a full WCAG audit, undo, and bulk actions.

## Architecture

```
Browser ── React app (Vite, port 5173) ──/api──▶ FastAPI (port 8000) ──▶ SQLAlchemy Core ──▶ SQLite file
```

- In development, Vite proxies `/api` to the backend, so the browser only talks to one origin.
- The frontend loads each list in full and does searching, sorting and filtering in the browser (R-TBL-5).
- The backend owns the business rules: probabilities, close dates on Won and Lost, stage changes, delete rules and dashboard figures. The frontend never works these out by itself, apart from the instant totals on the pipeline (R-PIPE-6), which the server's answer then confirms.

### Repository layout

```
AGENTS.md               agent instructions, commands and change workflow
package.json            npm scripts and workspaces
playwright.config.ts    Playwright Test config (ports 8100/5180, temp DB)
pyproject.toml, uv.lock Python project, ruff/ty settings, and locked dependencies
.gitleaks.toml          secret-scanning rules allowing git-ignored .env files
scripts/gitleaks.mjs    cross-platform runner for gitleaks detect and dir scans
.agents/                Antigravity/Gemini hooks, brand skill and MCP config
.claude/                Claude Code settings, hooks, subagents and brand skill
backend/
  app/
    main.py             FastAPI app, /api routers, lifespan DB init, test reset
    db.py               engine, metadata, tables, foreign keys pragma
    errors.py           404 and 422 {field, message} error handlers
    schemas.py          Pydantic models for requests and validation
    rules.py            stages, probabilities, late, task status, furthest stage
    positions.py        card ordering (midpoint, ends, renumbering)
    queries.py          shared queries for deals, contacts, timelines
    routes/             organizations, contacts, deals, activities, dashboard, meta
    seed.py             sample data, also run by `npm run seed`
  tests/                pytest unit and API tests
frontend/
  eslint.config.js      ESLint flat config (TypeScript, React Hooks, jsx-a11y, complexity <= 15)
  .prettierrc           Prettier formatting options
  src/
    api/                typed fetch client, types, and TanStack Query hooks
    components/         DataTable, ConfirmDelete, QueryState, Badge, Timeline, Toast, TopBar, charts/, forms/
    lib/                format, pipeline, and dashboard helpers
    pages/              Dashboard, Pipeline (and pipeline/), Deals, Contacts, Organizations, record pages
    theme/              brand tokens and global styles
e2e/                    Playwright fixtures and end-to-end specs
docs/
  spec.md               product summary and index to area specs
  specs/                one spec file per product area
  TECH_STACK.md         technology stack and test layers
  STATUS.md             running instructions and progress log
  Review.md             code review policy
  mockups/              HTML and PNG design references
  changes/<branch>/     intent.md and plan.md for each change
data/                   accountable.db (git-ignored)
```

### Libraries

Popular, well-supported libraries rather than custom code:

| Need | Library |
|------|---------|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables (sort, search) | TanStack Table |
| Forms and validation | React Hook Form + Zod (`@hookform/resolvers`) |
| Charts | Recharts |
| Pipeline drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Accessible dialogs, menus, popovers | Radix UI primitives (`react-dialog`, `react-dropdown-menu`, `react-popover`) |
| Icons | Lucide React (`lucide-react`) |
| Dates | date-fns |
| Bundled fonts | `@fontsource` packages for Instrument Sans, Instrument Serif and JetBrains Mono |
| Running two processes | concurrently |
| Backend validation | Pydantic (with FastAPI) |

### Database conventions

SQLite file at `data/accountable.db`, or the path in `ACCOUNTABLE_DB` (the tests set this). Foreign keys are switched on for every connection.

- Money is stored as whole cents to avoid rounding errors.
- Stages and statuses are stored as lowercase text with a check constraint.
- Indexes on every foreign key, on `deals.stage`, `(deals.stage, deals.position)`, and `activities.follow_up_date`.

(Table definitions live in [organizations.md](organizations.md), [contacts.md](contacts.md), [deals.md](deals.md), and [activities.md](activities.md).)

### API conventions and shared endpoints

All under `/api`, JSON in and out. Money in the API is in cents (`value_cents`); the frontend formats it. Dates are ISO 8601.

| Method and path | What it does |
|-----------------|--------------|
| `GET /health` | Health check (`{"status": "ok"}`) |
| `GET /{kind}/{id}/delete-impact` | Counts for the delete dialog (R-DEL-2), for organizations, contacts and deals |
| `GET /meta` | Stages with their usual probabilities, statuses, activity types, and server `today` |
| `POST /test/reset` | Available only when `ACCOUNTABLE_TEST_MODE=1`; resets the database to sample data between E2E tests |

Errors: 404 for a missing record, 422 with `{field, message, errors}` for a validation error.

"Today" is the server's local date (`ACCOUNTABLE_TODAY` overrides it in tests).

(Entity endpoints live in [organizations.md](organizations.md), [contacts.md](contacts.md), [deals.md](deals.md), [pipeline.md](pipeline.md), [activities.md](activities.md), and [dashboard.md](dashboard.md).)
