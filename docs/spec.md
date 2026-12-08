# Accountable — Product Specification

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product overview

Accountable is a local sales CRM for a single salesperson running on their own computer (the foundation of a broader business management system). It focuses on everyday CRM essentials:

- **Dashboard**, the landing page: sales performance at a glance, rolling 12-month revenue and deals-won charts, open pipeline breakdown, sales funnel, follow-up tasks (due now and coming up), and recent activity.
- **Pipeline**: deals as draggable cards arranged by stage, with instant column and board totals, card filtering, inline "Add deal", and folded Won and Lost columns.
- **Deals**: searchable, sortable table of potential sales with stage, value, probability and close date (with late deals marked), plus individual deal record pages and timelines.
- **Contacts**: searchable, sortable table of people (leads, qualified contacts and customers) with a status filter, plus individual contact pages showing their organization, deals and combined timeline.
- **Organizations**: searchable, sortable table of companies, plus individual organization pages listing their contacts and deals.

This document is the authoritative specification for Accountable as it stands today. The technical stack is in `docs/TECH_STACK.md`. Visual design follows the brand guidelines (`.agents/skills/brand/SKILL.md` / `.claude/skills/brand/SKILL.md`), guided by mockup B ([`docs/mockups/b-dashboard.html`](mockups/b-dashboard.html) and [`docs/mockups/b-pipeline.html`](mockups/b-pipeline.html)); where this spec and a mockup differ, this spec wins.

---

## 1. Requirements

Each requirement has an ID, so tests and status notes can refer to it.

### 1.1 Running the app

| ID | Requirement |
|----|-------------|
| R-RUN-1 | `npm run dev` starts the backend and the frontend together on Mac, Linux and Windows, and prints the URL to open. |
| R-RUN-2 | Opening that URL lands on the Dashboard. |
| R-RUN-3 | On first start, when the database file doesn't exist yet, the backend creates it and fills it with the sample data. |
| R-RUN-4 | `npm run seed` deletes all data and loads the sample data again. |
| R-RUN-5 | Every change is saved to the database at once, and is still there after a browser refresh and after a restart. |
| R-RUN-6 | The app needs no internet connection. Fonts are bundled with the frontend, not loaded from Google Fonts at runtime. |
| R-RUN-7 | `npm test` runs the frontend, backend and end-to-end tests against a database of their own, and fails if any test fails. |

### 1.2 Records and fields

| ID | Requirement |
|----|-------------|
| R-DATA-1 | **Organization**: name (required), website, industry, notes. |
| R-DATA-2 | **Contact**: name (required), email, phone, job title, organization (optional), status (required: `lead`, `qualified` or `customer`, defaulting to `lead`). |
| R-DATA-3 | **Deal**: name (required), organization (optional), main contact (optional), stage (required), value in US dollars (required, 0 or more, whole cents), probability of close (0–100), close date (optional), and its place in its pipeline column. |
| R-DATA-4 | **Activity**: type (required: `note`, `call` or `email`), description (required), date it happened (required, defaulting to today), the contact or the deal it relates to (exactly one of them), follow-up date (optional), done (defaults to no). |
| R-DATA-5 | **Stage change**: a system entry with the deal, the stage it moved from, the stage it moved to and when. Stage changes are written by the app, not by the user, and can't be edited or deleted. |
| R-DATA-6 | Stages, in order: New, Qualified, Proposal, Negotiation, Won, Lost. Won and Lost are closed; the rest are open. The stages can't be changed. |
| R-DATA-7 | Each stage has a usual probability: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A new deal takes its stage's probability unless one is entered. When a deal changes stage, it takes the new stage's probability, replacing any probability set by hand unless a new probability is entered in the same edit. |
| R-DATA-8 | When a deal moves to Won or Lost and has no close date, or its close date is in the future, the close date becomes today. The user can still edit it afterwards. |
| R-DATA-9 | Forms reject a missing required field, a malformed email or website, a negative value and a probability outside 0–100. The error shows next to the field. The backend checks the same rules and returns a 422 with the field name. |

### 1.3 Deleting

| ID | Requirement |
|----|-------------|
| R-DEL-1 | Every delete opens a confirmation dialog first. Cancel leaves everything as it was. |
| R-DEL-2 | The dialog says what will happen to linked records, with counts. For example: "Delete Northwind Traders? Its 4 contacts and 3 deals will be kept, with no organization." |
| R-DEL-3 | Deleting an organization keeps its contacts and deals, and clears their organization. |
| R-DEL-4 | Deleting a contact deletes the activities logged on that contact. It keeps the deals where they were the main contact, and clears their main contact. Activities logged on those deals are kept. |
| R-DEL-5 | Deleting a deal deletes its activities and its stage changes. |
| R-DEL-6 | Deleting an activity deletes only that activity. |

### 1.4 Tables (Organizations, Contacts, Deals)

| ID | Requirement |
|----|-------------|
| R-TBL-1 | Each table has a search box that filters rows as you type, matching any visible text column (including formatted values, dates and "Late"), ignoring case. |
| R-TBL-2 | Clicking a column heading sorts by that column; clicking again reverses the order. An arrow shows the current sort. |
| R-TBL-3 | An "Add" button opens a form for a new record. The new record appears in the table straight away. |
| R-TBL-4 | Each row has Edit and Delete actions. Clicking anywhere else on the row opens the record's page. |
| R-TBL-5 | Searching, sorting and filtering happen in the browser on the full list, with no paging, and stay fast with up to 500 rows. |
| R-TBL-6 | When the table is empty, or the search finds nothing, it says so and offers the Add button. |
| R-TBL-7 | Contacts has a status filter: All, Lead, Qualified, Customer, with a count next to each. |
| R-TBL-8 | Deals that are open and past their close date are marked "Late" in the Deals table. |

Columns:

- **Organizations**: Name, Industry, Website, Contacts (count), Open deals (count), Open value.
- **Contacts**: Name, Organization, Job title, Email, Phone, Status.
- **Deals**: Name, Organization, Main contact, Stage, Value, Probability, Close date.

### 1.5 Record pages

| ID | Requirement |
|----|-------------|
| R-REC-1 | **Organization page**: its details, its contacts and its deals, each linked to its own page, plus buttons to add linked contacts or deals. |
| R-REC-2 | **Contact page**: their details, a link to their organization, the deals where they are the main contact (with "Add deal"), and their timeline. |
| R-REC-3 | **Deal page**: its details, links to its organization and main contact, and its timeline. |
| R-REC-4 | A timeline lists entries newest first. A contact's timeline holds the activities logged on the contact, plus the activities and stage changes of the deals where they are the main contact, each labelled with the deal's name. A deal's timeline holds its activities and stage changes. |
| R-REC-5 | From a contact or deal page you can log an activity, and edit or delete any activity in its timeline. Editing an activity keeps its original time of day when the date is unchanged (and preserves its time of day if moved to another date). |
| R-REC-6 | Each record page has Edit and Delete for the record itself. Deleting navigates back to the section list without refetching the deleted record. |

### 1.6 Pipeline

| ID | Requirement |
|----|-------------|
| R-PIPE-1 | One column per stage, in stage order, each holding its deals as cards. |
| R-PIPE-2 | A card shows the deal's name, organization, value, probability and close date. Late deals stand out. Clicking a card opens the deal's page. |
| R-PIPE-3 | Dragging a card to another column changes the deal's stage and probability, and writes a stage change. |
| R-PIPE-4 | A card can be dropped anywhere in a column, including higher or lower in its own column, and stays in that place after a refresh. Moving within a column writes no stage change. |
| R-PIPE-5 | The board header shows the total value and expected revenue of all open deals. Each column header shows its own count, total value and expected revenue. |
| R-PIPE-6 | Totals change as soon as a card is dropped, without waiting for the server. If the server refuses the move, the card goes back and an error message shows. |
| R-PIPE-7 | Each column has an "Add deal" button that opens the deal form with that stage already chosen. The new card appears at the top of the column. |
| R-PIPE-8 | A filter box above the board hides the cards whose name, organization and main contact don't match. The totals still count every deal. |
| R-PIPE-9 | Won and Lost are folded into narrow columns that show their count and value. A card dropped on one moves the deal to that stage. Clicking a folded column opens a panel listing its deals, from which a deal can be opened or dragged back onto an open column. |

### 1.7 Activities and follow-ups

| ID | Requirement |
|----|-------------|
| R-ACT-1 | The activity form has type, description, date, an optional follow-up date, and "Done" (only shown when there's a follow-up date). |
| R-ACT-2 | An activity with a follow-up date that isn't done is a **task**. It is **overdue** when the follow-up date is before today, **due today** when it is today, and **upcoming** otherwise. |
| R-ACT-3 | A task can be marked done from the dashboard and from any timeline with one click. It then leaves the dashboard's task list. |
| R-ACT-4 | Each deal stage change appears in the deal's timeline, the main contact's timeline and the dashboard's recent activity as "Moved from Proposal to Negotiation". |

### 1.8 Dashboard

| ID | Requirement |
|----|-------------|
| R-DASH-1 | Four headline figures: open pipeline value, expected revenue (sum of value × probability over open deals), revenue won this month, and overdue follow-ups (count). |
| R-DASH-2 | A line chart of revenue won per month, and a bar chart of deals won per month, over the last 12 calendar months including this one. A deal counts in the month of its close date. |
| R-DASH-3 | A pipeline visual: value and count of open deals in each open stage. |
| R-DASH-4 | A sales funnel: for each stage from New to Won, the total value of deals that reached that stage or a later one. A deal's furthest stage is the latest stage it has been in, taken from its current stage and its stage changes. Lost deals count up to the furthest open stage they reached. |
| R-DASH-5 | Recent activity: the 10 latest activities and stage changes across all records, each linked to its record. |
| R-DASH-6 | Follow-ups, in two views: "Due now" (overdue tasks, oldest first, then those due today) and "Coming up" (the next 14 days), each with a count. Each task can be marked done and links to its record. |
| R-DASH-7 | Every figure is worked out from the current data each time the dashboard loads. |

### 1.9 Sample data

| ID | Requirement |
|----|-------------|
| R-SEED-1 | About 12 organizations across at least 6 industries; about 40 contacts across all three statuses; about 35 deals across all six stages; about 120 activities. |
| R-SEED-2 | Won and lost deals spread over the last 12 months, so both dashboard charts have data in most months. |
| R-SEED-3 | Open deals with close dates over the next few months, and at least 4 open deals that are late. |
| R-SEED-4 | Stage changes that match each deal's history, so the funnel and timelines look real. |
| R-SEED-5 | Follow-ups that are overdue, due today and upcoming, and some that are done. |
| R-SEED-6 | Dates are relative to the day the seed runs, so the data looks current whenever it is loaded. The seed is deterministic apart from that. |
| R-SEED-7 | Names, companies, emails and websites are made up. Emails and websites use `example.com`-style domains. |

### 1.10 Quality

| ID | Requirement |
|----|-------------|
| R-Q-1 | Works in current Chrome and Edge, on screens 1280 px wide and wider. |
| R-Q-2 | Forms, tables, dialogs and menus work from the keyboard, with a visible focus ring. Dialogs trap focus and close with Escape. |
| R-Q-3 | Text meets WCAG AA contrast (4.5:1 for body text, 3:1 for large text and UI parts). |
| R-Q-4 | No errors in the browser console during normal use. |
| R-Q-5 | Every screen shows a loading state while it waits for data, and a plain error message with a "Try again" button if the backend can't be reached (or a "Back to ..." link when a record returns 404/422). |
| R-Q-6 | Before a release is called done, someone walks through every section and action in a real browser, checking each screen by eye with no console errors. |
| R-Q-7 | Light mode is the default; a toggle on the top bar switches between light and dark mode on every page (including charts, dialogs and messages) and remembers the choice across reloads. |

### 1.11 Out of scope (current product)

- Sign-in, user accounts or multiple users.
- Automatic dark mode following the device's system setting, or mobile/phone layouts.
- AI features, or email, calendar or phone integrations.
- Currencies other than US dollars.
- Reports beyond the dashboard, tags or custom fields, customizable pipeline stages, or importing/exporting data.
- Keyboard dragging on the pipeline, a full WCAG audit, undo, and bulk actions.

---

## 2. Architecture

```
Browser ── React app (Vite, port 5173) ──/api──▶ FastAPI (port 8000) ──▶ SQLAlchemy Core ──▶ SQLite file
```

- In development, Vite proxies `/api` to the backend, so the browser only talks to one origin.
- The frontend loads each list in full and does searching, sorting and filtering in the browser (R-TBL-5).
- The backend owns the business rules: probabilities, close dates on Won and Lost, stage changes, delete rules and dashboard figures. The frontend never works these out by itself, apart from the instant totals on the pipeline (R-PIPE-6), which the server's answer then confirms.

### 2.1 Repository layout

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
  spec.md               this product specification
  TECH_STACK.md         technology stack and test layers
  STATUS.md             running instructions and progress log
  Review.md             code review policy
  mockups/              HTML and PNG design references
  changes/<branch>/     intent.md and plan.md for each change
data/                   accountable.db (git-ignored)
```

### 2.2 Libraries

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

### 2.3 Database

SQLite file at `data/accountable.db`, or the path in `ACCOUNTABLE_DB` (the tests set this). Foreign keys are switched on for every connection.

| Table | Columns |
|-------|---------|
| `organizations` | `id`, `name`, `website`, `industry`, `notes`, `created_at`, `updated_at` |
| `contacts` | `id`, `name`, `email`, `phone`, `job_title`, `organization_id` → organizations (ON DELETE SET NULL), `status`, `created_at`, `updated_at` |
| `deals` | `id`, `name`, `organization_id` → organizations (SET NULL), `main_contact_id` → contacts (SET NULL), `stage`, `value_cents` (integer), `probability` (integer 0–100), `close_date`, `position` (real), `created_at`, `updated_at` |
| `activities` | `id`, `type`, `description`, `occurred_at`, `contact_id` → contacts (CASCADE), `deal_id` → deals (CASCADE), `follow_up_date`, `done`, `created_at`, `updated_at`; a check that exactly one of `contact_id` and `deal_id` is set |
| `stage_changes` | `id`, `deal_id` → deals (CASCADE), `from_stage`, `to_stage`, `changed_at` |

- Money is stored as whole cents to avoid rounding errors.
- Stages and statuses are stored as lowercase text with a check constraint.
- `position` orders cards within a column. A drop between two cards takes the midpoint of their positions; a drop at the top or bottom takes the neighbour's position minus or plus 1. When a gap gets too small (under 1e-6), the column is renumbered 1, 2, 3… in the same transaction.
- Indexes on every foreign key, on `deals.stage`, `(deals.stage, deals.position)`, and `activities.follow_up_date`.

### 2.4 API

All under `/api`, JSON in and out. Money in the API is in cents (`value_cents`); the frontend formats it. Dates are ISO 8601.

| Method and path | What it does |
|-----------------|--------------|
| `GET /health` | Health check (`{"status": "ok"}`) |
| `GET /organizations` | All organizations, with contact count, open deal count and open value |
| `POST /organizations`, `GET/PUT/DELETE /organizations/{id}` | Create, read, update, delete |
| `GET /organizations/{id}/related` | Its contacts and deals |
| `GET /contacts` | All contacts, with organization name |
| `POST /contacts`, `GET/PUT/DELETE /contacts/{id}` | Create, read, update, delete |
| `GET /contacts/{id}/timeline` | Timeline entries as in R-REC-4 |
| `GET /deals` | All deals, with organization and contact names, expected value and `is_late` |
| `POST /deals`, `GET/PUT/DELETE /deals/{id}` | Create, read, update, delete; a stage change through PUT follows R-DATA-7, R-DATA-8 and writes a stage change |
| `GET /deals/{id}/timeline` | Its activities and stage changes |
| `POST /deals/{id}/move` | Body `{stage, before_id, after_id}`: changes stage if different and sets the position between the two neighbours. Returns the updated deal. |
| `POST /activities`, `GET/PUT/DELETE /activities/{id}` | Create, read, update, delete |
| `POST /activities/{id}/done` | Marks a task done (body `{done: true/false}`) |
| `GET /{kind}/{id}/delete-impact` | Counts for the delete dialog (R-DEL-2), for organizations, contacts and deals |
| `GET /dashboard` | All dashboard figures (R-DASH-1 to R-DASH-6) in one response |
| `GET /meta` | Stages with their usual probabilities, statuses, activity types, and server `today` |
| `POST /test/reset` | Available only when `ACCOUNTABLE_TEST_MODE=1`; resets the database to sample data between E2E tests |

Errors: 404 for a missing record, 422 with `{field, message, errors}` for a validation error.

"Today" is the server's local date (`ACCOUNTABLE_TODAY` overrides it in tests).

---

## 3. Design

### 3.1 Brand tokens

Defined once as CSS custom properties in `frontend/src/theme/tokens.css`, and used everywhere else by name.

**Fonts**

| Token | Font | Used for |
|-------|------|----------|
| `--font-sans` | Instrument Sans | Headings, body, labels, buttons |
| `--font-serif` | Instrument Serif | Accent only: the Dashboard greeting line and empty-state messages |
| `--font-mono` | JetBrains Mono | Money, percentages, counts, dates in tables and cards |

Numbers in tables and figures use tabular figures so columns line up.

**Colours**

| Token | Value | Use |
|-------|-------|-----|
| `--sea-green` | `#06D6A0` | Primary buttons and fills (Midnight text), Won |
| `--marigold` | `#FFC145` | Secondary fills (Midnight text) |
| `--coral` | `#F78C6B` | Tertiary fills (Midnight text) |
| `--cerulean` | `#118AB2` | Information, links on fills |
| `--raspberry` | `#EF476F` | Alerts: late, overdue, destructive buttons, Lost |
| `--midnight` | `#073B4C` | Ink on light backgrounds, Dashboard Hero left card |
| `--sea-mist` | `#CDD8DB` | Ink on dark backgrounds |
| `--page` | `#F0F4F5` (light) / `#04232E` (dark) | Page background |
| `--panel` | `#FFFFFF` (light) / `#000000` (dark) | Panels and cards |
| `--muted` | Midnight at 65% (light) / Sea Mist at 70% (dark) | Secondary text, such as labels and hints (meets 4.5:1 contrast) |

Text-safe `-text` variants pass 4.5:1 contrast on `--panel` and `--page` in both modes (darkened on light backgrounds; lightened where needed on dark backgrounds):

| Token | Light value | Use |
|-------|-------------|-----|
| `--sea-green-text` | `#037A5B` | Positive figures, "Customer", "Won" text |
| `--marigold-text` | `#8A5A00` | "Lead" text, warnings |
| `--coral-text` | `#B4492A` | Coral text |
| `--cerulean-text` | `#0E7395` | Links, "Qualified" text |
| `--raspberry-text` | `#C42850` | "Late", "Overdue", error messages |
| `--raspberry-on-dark` | `#FF8EA8` | Overdue figure on Midnight background |

**Badges** use a subtle tint of the colour (15% over white in light mode; dark-surface tint in dark mode) with the matching `-text` colour, so small text stays readable.

**Stage colours:** New Cerulean, Qualified Marigold, Proposal Coral, Negotiation Midnight at 60%, Won Sea Green, Lost Raspberry.

**Contact status colours:** Lead Marigold, Qualified Cerulean, Customer Sea Green.

**Chart series:** Sea Green first, then Marigold, Coral, Cerulean, Raspberry. Revenue won is Sea Green; deals won is Marigold.

**Surfaces and shape**

- Panels and cards use `--panel` on `--page` (white on `#F0F4F5` in light mode; black `#000000` on `#04232E` in dark mode), rounded (12 px radius for panels, 10 px for cards, 8 px for inputs and buttons), with no outline and soft shadow (`--shadow`). Light mode keeps its exact appearance apart from the theme toggle; charts, dialogs and messages follow the active mode via tokens.
- No border on a single edge of a panel and no single line across the top of the page. Table rows use spacing and hover tint rather than ruled lines.
- Gradients only in chart area fills.
- Spacing on a 4 px grid; panel padding 24 px; gap between panels 24 px.
- Type scale: page title 28/36 semibold, section title 18/26 semibold, body 14/22, small 12/18; headline figures in JetBrains Mono.

### 3.2 Writing in the UI

- Plain business English, short labels, no jargon, no exclamation marks.
- Money always shows its currency: `$48,500` in tables and cards, `$1.2M` on chart axes and funnel labels, and `USD` beside form fields.
- Buttons say what they do: "Add contact", "Save deal", "Delete organization", "Mark done".
- Dates show as `12 Mar 2026` in tables, and as "Today", "Yesterday" or "3 days overdue" where clearer.
- Confirmation dialogs name the record and say what happens to linked records (R-DEL-2).
- Empty states say what's missing and offer the next step: "No deals yet. Add the first one."

### 3.3 App shell

- Sticky `--panel` top bar, 64 px high, soft shadow and no outline: Accountable wordmark (Sea Green circle with Midnight dot) on the left, followed by text tabs: Dashboard, Pipeline, Deals, Contacts, Organizations. Current tab has primary ink (`--midnight` in light mode, `--sea-mist` in dark mode) semibold text and a 3 px rounded Sea Green underline bar.
- On the far right of the top bar is an icon button toggle (Moon icon in light mode, Sun icon in dark mode, with an accessible label) that switches between light and dark mode across every page and remembers the choice.
- Content centred at max width 1376 px with 32 px side padding. No global search box or user avatar in the top bar.

### 3.4 Dashboard

1. **Hero panel** (Midnight left 400 px + `--panel` right; in dark mode, the left card stays Midnight and the right card uses the dark `--panel` surface):
   - Left: today's date in Sea Mist, dynamic Instrument Serif summary sentence with italic Sea Green emphasis (e.g. `"Two deals won today. *Three follow-ups* need you."` or `"Nothing due today."`), and 2 × 2 headline figures (Open pipeline, Expected revenue, Won this month, Overdue follow-ups in `--raspberry-on-dark` when > 0).
   - Right: "Revenue won" 12-month total and Recharts area chart with fade fill, hover crosshair tooltip, and keyboard-focusable month triggers.
2. **Three panels in a row**:
   - *Deals won*: 12-month Marigold bar chart with hover and keyboard-focus tooltips.
   - *Open pipeline*: 40 px stacked horizontal bar by open stage, stage legend (count, value, expected revenue), and "View board" link to `/pipeline`.
   - *Sales funnel*: New to Won vertical bars in stage colours with short-form value and stage-to-stage conversion percentages.
3. **Two panels in a row (3:2)**:
   - *Follow-ups*: segmented switch ("Due now · N", "Coming up · N"), checkbox button to mark done, description, type icon + record link, and due pill.
   - *Recent activity*: vertical feed of the 10 latest activities and stage changes with type icons, stage badges, record link, and timestamp.

### 3.5 List pages (Organizations, Contacts, Deals)

- Page header with title, record count, and primary "Add ..." button.
- Toolbar with search box (matching visible text, formatted money, dates, and "Late") and, on Contacts, the status segmented filter.
- 48 px rows, sticky sortable headings, right-aligned monospace numbers/dates, status/stage badges, row Edit/Delete icon buttons, keyboard row activation (`Enter`).
- Add/Edit forms in a 560 px Radix dialog with searchable `Combobox` selects for organization and main contact.

### 3.6 Record pages

- Header panel with name, label–value key facts, Edit and Delete buttons.
- Two-column layout below: Organization shows Contacts and Deals tables (with "Add contact" / "Add deal"); Contact shows Timeline (with deal links) and Organization + Deals sidebar; Deal shows Timeline and Organization + Main contact sidebar.
- Timeline groups entries by day newest first, shows activity edit/delete dropdown menus, quiet stage-change rows with badges, and follow-up chips with "Mark done" / "Reopen".

### 3.7 Pipeline

- Page header with card filter box (`Filter cards`) and `Add deal` button.
- Full-width summary panel with Open value, Expected revenue, and stacked stage bar with percentage labels.
- Four equal-width open columns + two 76 px folded columns (`Won`, `Lost`) with vertical labels and drop hints.
- Cards show name, Late badge when late, value, contact initials + contact/organization text, probability bar, and close date.
- Clicking a folded column opens a non-modal `ClosedDealsPanel` inside `DndContext` so closed deals can be opened or dragged back onto an open column.

### 3.8 Dialogs, messages and states

- Confirmation dialogs: `"Delete {name}?"`, linked-record impact sentence, `"Cancel"` and `"Delete {kind}"`.
- Bottom-right toast notifications for 4 seconds on save, delete, or move rollback.
- Loading: shimmer skeleton shapes matching content layout.
- Errors: network/server errors show `"Couldn't load {what}. Check the app is running, then try again."` with `"Try again"`; 404/422 errors on record pages show the server error message (e.g., `"That record no longer exists."`) with a `"Back to ..."` link.

---

## 4. Testing and quality checks

`npm test` runs all three test layers sequentially (with ≥80% unit test coverage enforced) and fails if any fail. `npm run check` runs formatting, linting (including max cyclomatic complexity 15), type checking (`tsc -b`, `ty`), secret scanning (`gitleaks`, configured in `.gitleaks.toml` to allow git-ignored `.env`), and `npm test` (`npm run check:quick` skips end-to-end tests; `npm run format` fixes formatting).

| Layer | Tool | Coverage |
|-------|------|----------|
| Backend unit and API | `uv run pytest` + `pytest-cov` (temporary DB, fixed `ACCOUNTABLE_TODAY`, ≥80% coverage) | Validation, probabilities, close dates, stage changes, delete rules & cascades, card positions & renumbering, timelines, dashboard math, seed coverage, 500-row performance, DB isolation (98 tests) |
| Frontend unit | `vitest run --coverage` (`Testing Library`, `@vitest/coverage-v8`, ≥80% coverage) | Formatting, badges, query loading/404/error states, data table search/sort/actions, delete confirmation wording, forms validation, contact filter, timeline, pipeline totals & rollback, dashboard charts/panels/summary, API client/hooks, pages (107 tests) |
| End to end | `playwright test` (installed Chrome, isolated ports 8100/5180 & temp DB) | First load, CRUD & persistence across refresh and fresh backend startup, linked record pages, activities & follow-ups, pipeline drag between/within columns, Won/Lost panels, move rollback, dashboard figures & chart tooltips, keyboard navigation & Escape, offline bundled fonts, error recovery, dark mode toggle & persistence |
