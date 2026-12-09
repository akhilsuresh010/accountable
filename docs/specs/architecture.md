# Architecture, Running and Seed Data

## Running the app

| ID | Requirement |
|----|-------------|
| R-RUN-1 | `npm run dev` starts the backend and the frontend together on Mac, Linux and Windows, reading `.env` (`DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`), and prints the URL to open. `npm start` builds the frontend and starts FastAPI serving `frontend/dist` and `/api` together locally (matching Render). |
| R-RUN-2 | Opening that URL shows the sign-in screen when signed out, and lands on the Dashboard when signed in. |
| R-RUN-3 | On startup, the backend runs database migrations against the configured database and seeds sample data when starting with an empty database (or on first local SQLite creation in tests). |
| R-RUN-4 | `npm run seed` deletes all CRM data and loads the sample data again, attributed to `"Sample data"`. |
| R-RUN-5 | Every change is saved to the database at once, and is still there after a browser refresh and after a restart. |
| R-RUN-6 | Accountable requires an internet connection at runtime to connect to Supabase (Postgres and Auth). Fonts remain bundled with the frontend, not loaded from Google Fonts at runtime. Automated tests still run offline without Supabase. |
| R-RUN-7 | `npm test` runs the frontend, backend and end-to-end tests against isolated SQLite databases and offline test authentication, with no Supabase access or secrets required, and fails if any test fails. |

## Sample data

| ID | Requirement |
|----|-------------|
| R-SEED-1 | About 12 organizations across at least 6 industries; about 40 contacts across all three statuses; about 35 deals across all six stages; about 120 activities. |
| R-SEED-2 | Won and lost deals spread over the last 12 months, so both dashboard charts have data in most months. |
| R-SEED-3 | Open deals with close dates over the next few months, and at least 4 open deals that are late. |
| R-SEED-4 | Stage changes that match each deal's history, so the funnel and timelines look real. |
| R-SEED-5 | Follow-ups that are overdue, due today and upcoming, and some that are done. |
| R-SEED-6 | Dates are relative to the day the seed runs, so the data looks current whenever it is loaded. The seed is deterministic apart from that. |
| R-SEED-7 | Names, companies, emails and websites are made up. Emails and websites use `example.com`-style domains. Seeded records and activities are attributed to `"Sample data"`. |

## Out of scope (current product)

- Roles, permissions, or per-user data isolation (everyone signed in can view and edit everything).
- Self-service sign-up, Google/OAuth sign-in, magic links, or password resets (users are added in the Supabase dashboard).
- Migrating existing data from a local SQLite file to Supabase (Supabase starts with the sample data).
- Mobile/phone layouts.
- AI features, or email, calendar or phone integrations.
- Currencies other than US dollars.
- Reports beyond the dashboard, tags or custom fields, customizable pipeline stages, or importing/exporting data.
- Keyboard dragging on the pipeline, a full WCAG audit, undo, and bulk actions.

## Architecture

```
Development:
  Browser (React app, Vite :5173 + Supabase Auth) ──/api──▶ FastAPI (:8000) ──▶ SQLAlchemy Core ──▶ Postgres (Supabase)

Production (Render web service):
  Browser (React SPA + Supabase Auth) ────────────────────▶ FastAPI (static frontend + /api) ──▶ SQLAlchemy Core ──▶ Postgres (Supabase)

Tests (offline):
  Tests / Playwright ──▶ FastAPI (ACCOUNTABLE_TEST_MODE=1) ──▶ SQLAlchemy Core ──▶ Local SQLite DB
```

- In development, Vite proxies `/api` to the backend, so the browser only talks to one origin.
- In production, Accountable deploys to Render's free plan as a single web service defined in `render.yaml`: FastAPI serves both the built frontend assets (`frontend/dist`) with SPA fallback routing and `/api/*`, runs database migrations on startup, and answers at its `onrender.com` URL. Supabase environment variables (`DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`) are configured in `.env` locally and in Render's environment settings (never committed in `render.yaml`).
- Authentication uses Supabase Auth (email and password). The browser holds only `SUPABASE_PUBLISHABLE_KEY` (fetched at runtime via `GET /api/auth/config` so the static bundle stays environment-independent). The backend verifies the bearer JWT on every protected API request and reads user identity and display name from the token (see [auth.md](auth.md)).
- The frontend loads each list in full and does searching, sorting and filtering in the browser (R-TBL-5). Top-bar global search queries `GET /api/search` on the backend with case-insensitive matching identical on SQLite and Postgres.
- The backend owns the business rules: probabilities, close dates on Won and Lost, stage changes, delete rules, attribution stamping, and dashboard figures. The frontend never works these out by itself, apart from the instant totals on the pipeline (R-PIPE-6), which the server's answer then confirms.

### Repository layout

```
AGENTS.md               agent instructions, commands and change workflow
package.json            npm scripts and workspaces
render.yaml             Render free-plan single web service config (env vars set in Render)
playwright.config.ts    Playwright Test config (ports 8100/5180, temp DB, test auth mode)
pyproject.toml, uv.lock Python project, ruff/ty settings, and locked dependencies
.gitleaks.toml          secret-scanning rules allowing git-ignored .env files
scripts/gitleaks.mjs    cross-platform runner for gitleaks detect and dir scans
.agents/                Antigravity/Gemini hooks, brand skill and MCP config
.claude/                Claude Code settings, hooks, subagents and brand skill
backend/
  app/
    main.py             FastAPI app, /api routers, static SPA serving, startup migrations
    db.py               engine (Postgres / SQLite), metadata, and tables
    migrations.py       idempotent startup migrations (`schema_migrations` tracking)
    auth.py             bearer JWT verification, user identity extraction, test auth support
    errors.py           401, 404 and 422 {field, message} error handlers
    schemas.py          Pydantic models for requests and validation
    rules.py            stages, probabilities, late, task status, furthest stage
    positions.py        card ordering (midpoint, ends, renumbering)
    queries.py          shared queries for deals, contacts, timelines, global search
    routes/             auth, search, organizations, contacts, deals, activities, dashboard, meta
    seed.py             sample data ("Sample data" attribution), also run by `npm run seed`
  tests/                pytest unit and API tests (SQLite, offline)
frontend/
  eslint.config.js      ESLint flat config (TypeScript, React Hooks, jsx-a11y, complexity <= 15)
  .prettierrc           Prettier formatting options
  src/
    api/                typed fetch client (bearer auth + 401 handling), types, and TanStack Query hooks
    auth/               Supabase Auth / test-mode session provider and helpers
    components/         DataTable, ConfirmDelete, QueryState, Badge, Timeline, Toast, TopBar, GlobalSearch, UserMenu, charts/, forms/
    lib/                format, pipeline, and dashboard helpers
    pages/              SignIn, Dashboard, Pipeline (and pipeline/), Deals, Contacts, Organizations, record pages
    theme/              brand tokens, light/dark/system ThemeProvider, and global styles
e2e/                    Playwright fixtures and end-to-end specs (offline test auth)
docs/
  spec.md               product summary and index to area specs
  specs/                one spec file per product area
  TECH_STACK.md         technology stack and test layers
  STATUS.md             running instructions and progress log
  Review.md             code review policy
  mockups/              HTML and PNG design references
  changes/<branch>/     intent.md and plan.md for each change
data/                   local SQLite DB when used (git-ignored)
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

- Primary database in development and production is Postgres on Supabase (`DATABASE_URL` in `.env` or Render environment variables), accessed via SQLAlchemy Core.
- Automated tests (and local test runs via `ACCOUNTABLE_DB`) use SQLite with foreign keys switched on for every connection.
- Schema migrations run automatically when the backend starts and keep SQLite and Postgres schemas aligned.
- `organizations`, `contacts`, `deals`, and `activities` record `created_by_id`, `created_by_name`, `updated_by_id`, `updated_by_name` (`stage_changes` records `changed_by_id`, `changed_by_name`).
- Money is stored as whole cents to avoid rounding errors.
- Stages and statuses are stored as lowercase text with a check constraint.
- Case-insensitive search queries use SQLAlchemy expressions (e.g. `ilike` / `func.lower`) that behave identically on SQLite and Postgres.
- Indexes on every foreign key, on `deals.stage`, `(deals.stage, deals.position)`, and `activities.follow_up_date`.

(Table definitions live in [auth.md](auth.md), [organizations.md](organizations.md), [contacts.md](contacts.md), [deals.md](deals.md), and [activities.md](activities.md).)

### API conventions and shared endpoints

All under `/api`, JSON in and out. Money in the API is in cents (`value_cents`); the frontend formats it. Dates are ISO 8601. Every route except `GET /health`, `GET /auth/config`, and `POST /test/*` (when `ACCOUNTABLE_TEST_MODE=1`) requires a valid bearer token and returns `401` otherwise.

| Method and path | What it does |
|-----------------|--------------|
| `GET /health` | Public health check (`{"status": "ok"}`) for Render and local readiness checks |
| `GET /auth/config` | Public runtime auth configuration (`supabase_url`, `supabase_publishable_key`, `test_mode`) |
| `GET /search?q=...` | Case-insensitive substring search on record names, returning up to 8 matches per group (`organizations`, `contacts`, `deals`) |
| `GET /{kind}/{id}/delete-impact` | Counts for the delete dialog (R-DEL-2), for organizations, contacts and deals |
| `GET /meta` | Stages with their usual probabilities, statuses, activity types, and server `today` |
| `POST /test/login` | Available only when `ACCOUNTABLE_TEST_MODE=1`; signs in a test user without Supabase |
| `POST /test/reset` | Available only when `ACCOUNTABLE_TEST_MODE=1`; resets the database to sample data between E2E tests |

Errors: 401 for missing/invalid authentication, 404 for a missing record, 422 with `{field, message, errors}` for a validation error.

"Today" is the server's local date (`ACCOUNTABLE_TODAY` overrides it in tests).

(Entity endpoints live in [auth.md](auth.md), [organizations.md](organizations.md), [contacts.md](contacts.md), [deals.md](deals.md), [pipeline.md](pipeline.md), [activities.md](activities.md), and [dashboard.md](dashboard.md).)
