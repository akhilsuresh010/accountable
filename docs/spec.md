# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design that can be built and tested. The intent says what and why. This spec says how. If the two disagree, the intent wins, and this spec gets fixed.

The stack is the one in `docs/TECH_STACK.md`. The look follows the brand (`.claude/skills/brand`). The chosen design is mockup B: [`docs/mockups/b-dashboard.html`](mockups/b-dashboard.html) and [`docs/mockups/b-pipeline.html`](mockups/b-pipeline.html), with screenshots beside them. Where this spec and the mockup differ, this spec wins.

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
| R-DATA-7 | Each stage has a usual probability: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A new deal takes its stage's probability unless one is entered. When a deal changes stage, it takes the new stage's probability, replacing any probability set by hand. |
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
| R-TBL-1 | Each table has a search box that filters rows as you type, matching any visible text column, ignoring case. |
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
| R-REC-1 | **Organization page**: its details, its contacts and its deals, each linked to its own page. |
| R-REC-2 | **Contact page**: their details, a link to their organization, the deals where they are the main contact, and their timeline. |
| R-REC-3 | **Deal page**: its details, links to its organization and main contact, and its timeline. |
| R-REC-4 | A timeline lists entries newest first. A contact's timeline holds the activities logged on the contact, plus the activities and stage changes of the deals where they are the main contact, each labelled with the deal's name. A deal's timeline holds its activities and stage changes. |
| R-REC-5 | From a contact or deal page you can log an activity, and edit or delete any activity in its timeline. |
| R-REC-6 | Each record page has Edit and Delete for the record itself. |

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
| R-Q-5 | Every screen shows a loading state while it waits for data, and a plain error message with a "Try again" button if the backend can't be reached. |
| R-Q-6 | Before the MVP is called done, someone walks through every section and action in a real browser, as in intent success criterion 8. |

### 1.11 Not in the MVP

Everything listed under "Not in the MVP" in `docs/intent.md`, plus: keyboard dragging on the pipeline, a full WCAG audit, undo, and bulk actions.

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
package.json            npm scripts and workspaces
pyproject.toml, uv.lock
backend/
  app/
    main.py             FastAPI app and router setup
    db.py               engine, metadata, tables
    schemas.py          Pydantic models for requests and responses
    rules.py            stages, probabilities, late, task status
    routes/             organizations, contacts, deals, activities, pipeline, dashboard
    seed.py             sample data, also run by `npm run seed`
  tests/
frontend/
  src/
    api/                typed fetch functions and query hooks
    components/         shared UI: Table, Dialog, Form fields, Badge, Card, Timeline
    pages/              Dashboard, Organizations, Contacts, Deals, Pipeline, record pages
    theme/              brand tokens and global styles
e2e/
data/                   accountable.db (git-ignored)
```

### 2.2 Libraries

Popular, well-supported libraries rather than custom code:

| Need | Library |
|------|---------|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables (sort, search) | TanStack Table |
| Forms and validation | React Hook Form + Zod |
| Charts | Recharts |
| Pipeline drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Accessible dialogs, menus, selects | Radix UI primitives |
| Dates | date-fns |
| Bundled fonts | `@fontsource` packages for Instrument Sans, Instrument Serif and JetBrains Mono |
| Running two processes | concurrently |
| Backend validation | Pydantic (comes with FastAPI) |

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
- Indexes on every foreign key, on `deals.stage`, and on `activities.follow_up_date`.

### 2.4 API

All under `/api`, JSON in and out. Money in the API is in cents (`value_cents`); the frontend formats it. Dates are ISO 8601.

| Method and path | What it does |
|-----------------|--------------|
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
| `POST /activities`, `PUT/DELETE /activities/{id}` | Create, update, delete |
| `POST /activities/{id}/done` | Marks a task done (body `{done: true/false}`) |
| `GET /{kind}/{id}/delete-impact` | Counts for the delete dialog (R-DEL-2), for organizations, contacts and deals |
| `GET /dashboard` | All dashboard figures (R-DASH-1 to R-DASH-6) in one response |
| `GET /meta` | Stages with their usual probabilities, statuses and activity types, so the frontend doesn't repeat them |

Errors: 404 for a missing record, 422 with `{field, message}` for a validation error.

"Today" is the server's local date. The backend has one function that returns it, so tests can fix the date.

---

## 3. Design

### 3.1 Brand tokens

Defined once as CSS custom properties in `frontend/src/theme/`, and used everywhere else by name.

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
| `--midnight` | `#073B4C` | Text on light backgrounds |
| `--sea-mist` | `#CDD8DB` | Text on dark backgrounds (kept for later dark mode) |
| `--page` | `#F0F4F5` | Page background |
| `--panel` | `#FFFFFF` | Panels and cards |
| `--muted` | Midnight at 65% | Secondary text, such as labels and hints |

Sea Green and Marigold are too bright for small text on white. These darker versions are for text, icons and thin lines on light backgrounds; each passes 4.5:1 on white:

| Token | Value | Use |
|-------|-------|-----|
| `--sea-green-text` | `#037A5B` | Positive figures, "Customer", "Won" text |
| `--marigold-text` | `#8A5A00` | "Lead" text, warnings |
| `--coral-text` | `#B4492A` | Coral text |
| `--cerulean-text` | `#0E7395` | Links, "Qualified" text |
| `--raspberry-text` | `#C42850` | "Late", "Overdue", error messages |

White text on Cerulean or Raspberry fills is only used at 18.66 px bold or larger (large text); smaller labels on those fills use Midnight text or the light-tint style below.

**Badges** use a light tint of the colour (the colour at 15% over white) with the matching `-text` colour, so small text stays readable.

**Stage colours.** Won and Lost take their meaning colours, and the four open stages take the rest in the brand's order:

| Stage | Colour |
|-------|--------|
| New | Cerulean |
| Qualified | Marigold |
| Proposal | Coral |
| Negotiation | Midnight at 60% |
| Won | Sea Green |
| Lost | Raspberry |

**Contact status colours**: Lead Marigold, Qualified Cerulean, Customer Sea Green.

**Chart series**: Sea Green first, then Marigold, Coral, Cerulean, Raspberry, as the brand says. Revenue won is Sea Green; deals won is Marigold.

**Surfaces and shape**

- Panels and cards are white on the `#F0F4F5` page, rounded (12 px radius for panels, 10 px for cards, 8 px for inputs and buttons), with no outline. A soft shadow (`0 1px 2px rgba(7,59,76,.06), 0 4px 12px rgba(7,59,76,.06)`) separates them from the page.
- No border on a single edge of a panel and no single line across the top of the page. Rows in tables are separated by spacing and a faint row hover, not ruled lines.
- Gradients only in chart area fills (a fade from the series colour to transparent), nowhere else.
- Spacing on a 4 px grid; panel padding 24 px; gap between panels 24 px.
- Type scale: page title 28/36 semibold, section title 18/26 semibold, body 14/22, small 12/18. Headline figures 32/40 in JetBrains Mono.

### 3.2 Writing in the UI

- Plain business English, short labels, no jargon, no exclamation marks.
- Money always shows its currency: `$48,500` in tables and cards, `$1.2M` only on chart axes, and `USD` beside form fields.
- Buttons say what they do: "Add contact", "Save deal", "Delete organization", "Mark done".
- Dates show as `12 Mar 2026` in tables, and as "Today", "Yesterday" or "3 days overdue" where that is clearer.
- Confirmation dialogs name the record and say what happens to linked records (R-DEL-2).
- Empty states say what's missing and offer the next step: "No deals yet. Add the first one."

### 3.3 App shell

- A white top bar, 64 px high, with a soft shadow and no outline: the Accountable wordmark (a Sea Green circle with a Midnight dot) on the left, then the sections as text tabs: Dashboard, Pipeline, Deals, Contacts, Organizations. The current tab has Midnight semibold text and a 3 px rounded Sea Green bar beneath it; the others are muted.
- The top bar stays in place when the page scrolls.
- Content sits on the page background, centred, at most 1376 px wide with 32 px side padding. Each page has a header (title on the left, the page's main action on the right) and its content below in panels.
- Below 1280 px the layout still works, but isn't tuned.
- The mockup's global search box and user avatar in the top bar are not in the MVP: there's no cross-record search in the intent and no user accounts.

### 3.4 Dashboard

Layout from top to bottom:

1. **Hero panel**, full width, split into two:
   - *Left, 400 px, Midnight background*: today's date in Sea Mist ("Tuesday, 1 December 2026"), then one summary sentence in Instrument Serif at 32 px, with its key phrase in italic Sea Green, such as "Two deals won today. *Three follow-ups* need you." The sentence is built from the data: deals won today and tasks due now, or "Nothing due today." when there are none. Below it, the four headline figures in a 2 × 2 grid: Open pipeline, Expected revenue, Won this month, Overdue follow-ups. Each has a Sea Mist label, the figure in white JetBrains Mono, and a line of context ("19 open deals", "value × probability of close", "2 deals", "4 deals running late"). The overdue figure is light Raspberry (`#FF8EA8`, which passes on Midnight) when it isn't zero.
   - *Right, white*: "Revenue won", a subtitle "By month, last 12 months, in US dollars", the 12-month total in large JetBrains Mono on the right, and a line chart below: Sea Green line with a soft fade fill, dollar axis on the left, month labels below, a dot on the latest month, and a crosshair tooltip with the month, revenue and number of deals.
2. **Three panels in a row**, equal width:
   - *Deals won*: a bar chart of deals won per month, Marigold bars with rounded tops, the 12-month total in the corner.
   - *Open pipeline*: one stacked horizontal bar, 40 px high, split by open stage in stage colours, each segment's length its share of open value, with 2 px gaps. Below it, a legend table: stage colour, name and count, value, expected revenue. A "View board" link opens the Pipeline page.
   - *Sales funnel*: stages New to Won as vertical bars of decreasing height in stage colours, each topped with its value (short form, such as `$1.6M`), the stage name below, and the percentage that reached it from the stage before.
3. **Two panels in a row**, 3:2:
   - *Follow-ups*: a segmented switch, "Due now · 5" and "Coming up · 3" (R-DASH-6). Each row has a checkbox to mark it done, the description, the type icon with the linked record, and a due pill on the right: Raspberry tint for "5 days overdue", Marigold tint for "Today", neutral for a date.
   - *Recent activity*: a vertical feed with a thin connecting line. Each entry has a round type icon, the text, and below it the record as a link and when. Stage changes read "Moved from [Negotiation] to [Won]", with the stages as badges.

Charts follow the `dataviz` skill: light gridlines, no chart borders, direct labels where they fit, and tooltips that work with the keyboard.

### 3.5 List pages (Organizations, Contacts, Deals)

- Page header: title with the record count, and the "Add …" button (Sea Green, Midnight text) on the right.
- One panel holding a toolbar (search box on the left; on Contacts, the status filter as a segmented control beside it) and the table.
- Table: 48 px rows, sticky header, sortable headings with an arrow, money and dates right-aligned in JetBrains Mono, status and stage as badges. Row actions (Edit, Delete) are icon buttons at the end of the row, always visible to keyboard focus and shown on hover for the mouse. Late deals show a Raspberry "Late" badge beside the close date.
- Add and Edit open a dialog (560 px wide) with the form. Save is the primary button; Cancel is a plain button. Organization and main contact are searchable selects. Choosing a stage fills in its usual probability, which can then be changed.

### 3.6 Record pages

- A header panel with the name, key facts as label–value pairs (for a deal: stage badge, value, probability, expected value, close date; for a contact: status badge, organization, job title, email, phone), and Edit and Delete buttons.
- Below, two columns:
  - Organization: Contacts panel and Deals panel, each a compact table.
  - Contact: left, the timeline; right, Organization and Deals panels.
  - Deal: left, the timeline; right, Organization and Main contact panels.
- **Timeline**: a "Log activity" button at the top, then entries newest first, grouped by day. Each entry has a round icon for its type (note, call, email, stage change), the description, the time, and for tasks a follow-up chip ("Due 4 Dec", or Raspberry "2 days overdue") with a "Mark done" button. Activities have Edit and Delete in a small menu. Stage changes are shown in a quieter style, with the two stage badges. On a contact's timeline, entries from a deal carry the deal's name as a link.

### 3.7 Pipeline

- **Page header**: "Pipeline" on the left; on the right, the card filter box (R-PIPE-8) and the "Add deal" button.
- **Summary panel**, full width: open value with the count of open deals, expected revenue, both in JetBrains Mono, and a 14 px stacked bar of open value by stage in stage colours, labelled underneath with each stage's name and share ("Proposal 32%").
- **Board**: four open columns of equal width, then Won and Lost as folded columns 76 px wide (R-PIPE-9). Everything fits on a 1440 px screen with no sideways scrolling.
- **Column header**: a white panel above the cards with a dot in the stage colour, the stage name, the count, and an "Add deal" icon button; then "Value $268,000" and "Expected $142,800" on one line; then a thin meter in the stage colour showing the column's value against the largest column's.
- **Cards**: white, rounded, soft shadow. Deal name (semibold) with a Raspberry "Late" badge when late; the value in JetBrains Mono; a row with the main contact's initials in a small coloured circle, then "Contact · Organization" in muted text; a footer with a probability meter and percentage on the left and a calendar icon with the close date on the right (Raspberry text when late). A card with no main contact leaves out the initials.
- **Folded Won and Lost columns**: white, full height, with the stage dot, the count in a pill, the stage name and value written vertically, and "Drop to mark won" or "Drop to mark lost" at the bottom. They highlight in their stage colour when a card is dragged over them.
- **Dragging**: the card lifts with a stronger shadow and a slight tilt, a placeholder shows where it will land, and the column under it gets a Sea Green tint. On drop, the card stays where it was dropped and the summary panel and column headers update at once.

### 3.8 Dialogs, messages and states

- Confirmation dialogs: title "Delete {name}?", the linked-record sentence, and buttons "Cancel" and "Delete {kind}" (Raspberry fill, white bold text).
- After a save or delete, a short message appears in the bottom right for 4 seconds ("Deal saved", "Contact deleted").
- Loading: grey placeholder shapes in the layout of the content, not spinners, for anything that takes over 200 ms.
- Errors: a panel saying "Couldn't load deals. Check the app is running, then try again." with a "Try again" button.

---

## 4. Testing

| Layer | Tool | What it covers |
|-------|------|----------------|
| Backend unit and API | pytest with FastAPI's `TestClient`, a temporary database, a fixed "today" | Validation, probabilities on stage change, close date on Won and Lost, stage changes written, every delete rule, position ordering and renumbering, timelines (including deal entries on the main contact), every dashboard figure against known data, seed counts and coverage (R-SEED) |
| Frontend unit | Vitest and Testing Library | Money and date formatting, late and task status display, table search and sort, form validation messages, pipeline total calculation |
| End to end | Playwright Test with installed Chrome; the test run starts the app on its own database | Land on the dashboard with sample data; add, search, sort, edit and delete on each table; delete dialog wording and its effect on linked records; status filter; record pages and timelines; log an activity with a follow-up and see it on the dashboard; mark it done; drag a deal to another column and within a column, refresh and check it stayed; add a deal in a column; mark a deal won and see the dashboard change; no console errors on any page |

Each requirement ID above should be covered by at least one test, and tests name the IDs they cover.

---

## 5. Build order

1. Repo setup: npm workspaces, uv project, `npm run dev`, `npm test`, empty pages with the app shell and brand tokens.
2. Database, tables, rules and seed; `npm run seed`.
3. Organizations, Contacts and Deals: API, tables, forms, delete dialogs.
4. Record pages, activities and timelines.
5. Pipeline board with drag and drop.
6. Dashboard.
7. End-to-end tests, a full walk-through in the browser, and fixes.
