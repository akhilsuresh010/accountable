# Plan: building the Accountable MVP

This plan explains how to build what `docs/spec.md` describes, which in turn serves `docs/intent.md`. Requirement IDs such as R-PIPE-4 refer to the spec. The chosen design is mockup B (`docs/mockups/b-*.html`).

---

## 1. Files that change

Everything is new apart from `docs/STATUS.md`, which is updated at the end of each phase. `README.md` stays as it is.

### Repo root

| File | Purpose |
|------|---------|
| `package.json` | npm workspaces (`frontend`) and the scripts `dev`, `test` and `seed` |
| `package-lock.json` | Locked frontend and end-to-end dependencies |
| `pyproject.toml`, `uv.lock` | Backend dependencies: FastAPI, Uvicorn, SQLAlchemy, Pydantic, pytest, httpx |
| `.gitignore` | Ignore `data/`, `node_modules/`, `.venv/`, test output |
| `playwright.config.ts` | Uses installed Chrome, starts the app on its own ports and its own database |
| `data/` | Holds `accountable.db`; git-ignored |

### Backend (`backend/`)

| File | Purpose |
|------|---------|
| `app/main.py` | FastAPI app, `/api` routers, creates and seeds the database when it's new (R-RUN-3) |
| `app/db.py` | Engine, table definitions, foreign keys switched on for every connection, database path from `ACCOUNTABLE_DB` |
| `app/schemas.py` | Request and response models and the validation rules (R-DATA-9) |
| `app/rules.py` | Stages and probabilities, "today", late deals, task status, close date on Won and Lost, furthest stage |
| `app/positions.py` | Card ordering: midpoint, ends, renumbering (R-PIPE-4) |
| `app/routes/organizations.py` | Organization endpoints and delete impact |
| `app/routes/contacts.py` | Contact endpoints, timeline, delete impact |
| `app/routes/deals.py` | Deal endpoints, stage changes, move, timeline, delete impact |
| `app/routes/activities.py` | Activity endpoints and marking tasks done |
| `app/routes/dashboard.py` | All dashboard figures in one response |
| `app/routes/meta.py` | Stages, statuses and activity types |
| `app/seed.py` | Sample data relative to today, and the command for `npm run seed` |
| `tests/conftest.py` | Temporary database, fixed "today", test client |
| `tests/test_*.py` | Backend tests (see Proof) |

### Frontend (`frontend/`)

| File | Purpose |
|------|---------|
| `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` | Vite setup, `/api` proxy to the backend, Vitest setup |
| `src/main.tsx`, `src/App.tsx` | Router, query client, app shell |
| `src/theme/tokens.css`, `src/theme/global.css` | Brand tokens and base styles (spec 3.1), bundled fonts |
| `src/api/client.ts`, `src/api/*.ts` | Typed fetch functions and query hooks for each resource |
| `src/lib/format.ts` | Money, dates, "3 days overdue", short money (`$1.6M`) |
| `src/lib/pipeline.ts` | Column totals and the instant update after a drop (R-PIPE-6) |
| `src/components/TopBar.tsx` | Top bar and tabs (spec 3.3) |
| `src/components/DataTable.tsx` | Shared searchable, sortable table on TanStack Table |
| `src/components/ConfirmDelete.tsx` | Delete dialog with linked-record wording (R-DEL-2) |
| `src/components/forms/*.tsx` | Organization, contact, deal and activity forms |
| `src/components/Timeline.tsx` | Timeline entries, tasks, mark done |
| `src/components/Badge.tsx`, `Panel.tsx`, `Toast.tsx`, `Skeleton.tsx`, `ErrorPanel.tsx` | Shared UI pieces and states (spec 3.8) |
| `src/components/charts/*.tsx` | Revenue line, deals-won bars, pipeline stacked bar, funnel steps |
| `src/pages/Dashboard.tsx` | Dashboard (spec 3.4) |
| `src/pages/Pipeline.tsx` and `src/pages/pipeline/*.tsx` | Board, columns, cards, folded Won and Lost columns, closed-deals panel |
| `src/pages/Organizations.tsx`, `Contacts.tsx`, `Deals.tsx` | List pages |
| `src/pages/OrganizationPage.tsx`, `ContactPage.tsx`, `DealPage.tsx` | Record pages |
| `src/**/*.test.ts(x)` | Frontend unit tests (see Proof) |

### End-to-end (`e2e/`)

| File | Purpose |
|------|---------|
| `fixtures.ts` | Resets the test database before each test, fails a test on any console error |
| `*.spec.ts` | Browser tests (see Proof) |

### Docs

| File | Change |
|------|--------|
| `AGENTS.md` | Project map, commands (`npm test`, `npm run dev`, `npm run seed`), and status reminder |
| `docs/STATUS.md` | How to run the app, and progress after each phase |
| `docs/Review.md` | Review policy used before merging |
| `docs/spec.md` | Only fixed if building shows it's wrong, with the change noted in `STATUS.md` |
| `.agents/` | Antigravity / Gemini workspace skill (`skills/brand/SKILL.md`) and MCP config (`mcp_config.json`) |

---

## 2. Order of work

Each phase ends with its tests passing through `npm test`, and with a line added to `docs/STATUS.md`. A phase doesn't start until the one before it is done.

Each phase lists the spec IDs it delivers. An ID can appear in more than one phase when, for example, the backend rule comes first and the screen comes later. The traceability table in section 4 maps every ID to its phases and its tests.

### Phase 0: Foundations

- Set up the npm workspace, the uv project, and the `dev`, `test` and `seed` scripts. Check they work on Windows, and use nothing shell-specific.
- Add an empty FastAPI app with a health route, and a Vite app showing the top bar and five empty pages.
- Add the brand tokens and bundled fonts.
- Add a Playwright config and one smoke test that the app opens on the Dashboard.

**Delivers:** R-RUN-1, R-RUN-2 (the shell), R-RUN-6 (bundled fonts), R-RUN-7, R-Q-3 (the colour tokens).

**Done when** `npm run dev` opens the shell in Chrome, and `npm test` runs all three test layers and passes.

### Phase 1: Data and rules (backend)

- Define the tables, with foreign keys, cascades, set-null rules and check constraints.
- Write the rules module: stage probabilities, closing a deal as Won or Lost, whether a deal is late, task status, furthest stage, and the "today" function.
- Write the position logic for card order.
- Write the seed with dates relative to today. Hook up `npm run seed`, and seed automatically when the database is new.

**Delivers:** R-RUN-3, R-RUN-4, R-DATA-1 to R-DATA-8, R-DEL-3 to R-DEL-5 (cascades), R-PIPE-4 (positions), R-ACT-2 (task status), R-SEED-1 to R-SEED-7.

**Done when** the backend tests for rules, positions, delete cascades and seed coverage pass.

### Phase 2: API (backend)

- Add create, read, update and delete for organizations, contacts, deals and activities, all validated.
- Add delete impact, timelines, deal move, marking tasks done, meta, and the dashboard response.

**Delivers:** R-RUN-5 (saving), R-DATA-1 to R-DATA-5 and R-DATA-9 (through the API), R-DEL-2 (counts), R-DEL-3 to R-DEL-6, R-TBL-5, R-TBL-8, R-REC-4, R-PIPE-3, R-PIPE-6 (server side), R-ACT-3, R-ACT-4, R-DASH-1 to R-DASH-7 (the figures).

**Done when** each endpoint has API tests covering its rules, and the dashboard figures match hand-worked values for a small fixed dataset.

### Phase 3: Lists and forms (frontend)

- Write the API client and query hooks, plus loading and error states.
- Build the shared data table, then the Organizations, Contacts (with the status filter) and Deals pages.
- Build the forms with validation, the delete dialog, and the toasts.

**Delivers:** R-TBL-1 to R-TBL-8, R-DEL-1, R-DEL-2 (dialog), R-DATA-7 (the form fills in the probability), R-DATA-9 (form messages), R-RUN-5, R-Q-5, R-Q-2 (forms, tables and dialogs).

**Done when** each table can add, search, sort, edit and delete, and the end-to-end tests for lists pass.

### Phase 4: Record pages and activities

- Build the organization, contact and deal pages.
- Build the timeline. A contact's timeline includes the activities and stage changes of the deals where they're the main contact.
- Add logging, editing and deleting activities, follow-ups, and marking tasks done.

**Delivers:** R-REC-1 to R-REC-6, R-ACT-1 to R-ACT-4, R-DEL-6.

**Done when** the end-to-end tests for record pages and activities pass.

### Phase 5: Pipeline

- Build the summary panel, the four open columns and the cards.
- Add drag and drop with dnd-kit: moving between columns, moving within a column, the instant totals, and rolling back if the server refuses.
- Add the folded Won and Lost columns with their closed-deals panel, "Add deal" in a column, and the card filter.

**Delivers:** R-PIPE-1 to R-PIPE-9, R-DATA-6 and R-DATA-8 (on the board).

**Done when** the end-to-end pipeline tests pass, including that a card's place survives a refresh.

### Phase 6: Dashboard

- Build the hero panel, including the summary sentence, the headline figures and the revenue chart.
- Add the deals-won bars, the pipeline stacked bar, the funnel, the follow-ups with their two views, and the recent activity feed.

**Delivers:** R-DASH-1 to R-DASH-7, R-RUN-2 (the landing page with data), R-ACT-3 (mark done from the dashboard), R-ACT-4 (recent activity).

**Done when** the end-to-end dashboard tests pass, and the figures match the API.

### Phase 7: Finish and prove

- Fill gaps in the end-to-end tests until every requirement ID is covered.
- Check keyboard use and contrast (R-Q-2, R-Q-3).
- Check there are no console errors anywhere.
- Walk through every section and action in a real Chrome window, and fix what turns up.
- Re-run the traceability check (see section 4) and fill any gap it finds.
- Run `npm run dev` and `npm test` on a Mac or Linux machine as well as on Windows.
- Update `docs/STATUS.md` with how to run the app and what's done.

**Delivers:** R-Q-1 to R-Q-6, and the final proof of R-RUN-1 and R-RUN-6.

**Done when** everything under Proof has passed, including the manual walk-through.

---

## 3. Risk

| Risk | Effect | What we do about it |
|------|--------|---------------------|
| The commands behave differently on Windows, Mac and Linux, for example paths, `uv run`, or starting two processes | Success criterion 1 fails for someone non-technical | Use `concurrently` and npm scripts only, with no shell syntax. Test the commands on Windows first, as that's where we develop. |
| SQLite doesn't enforce foreign keys unless they're switched on for each connection | Deleting leaves orphan records, or cascades don't happen (R-DEL) | Switch them on in the connection event, and have backend tests for every delete rule |
| Card order drifts or collides after many moves | Cards jump after a refresh (R-PIPE-4) | Use positions with midpoints and renumber when the gaps get tiny. Test many moves in a row, including in tight gaps. |
| The instant totals disagree with the server, or a move fails | Wrong figures, or a card stuck in the wrong column | Calculate the instant totals with the same pure function that's unit tested. Use the server's answer as the final state, and roll back on an error. |
| Drag and drop is hard to automate in Playwright | Flaky pipeline tests | Use dnd-kit's pointer sensor with small, stepped mouse moves in the tests, and wait for the move request to finish before checking |
| Dates and "today" across time zones and month ends | Wrong month in the charts, wrong overdue count, flaky tests near midnight | Keep one "today" function on the server and fix it in the backend tests. The end-to-end tests check results relative to the seed, not exact dates. |
| The funnel depends on stage history | Funnel figures look wrong, or the seed doesn't match | The seed writes stage changes that fit each deal's history. Test the funnel on a small known dataset. |
| Tests touch real data | The user loses work (spec R-RUN-7) | Tests always set `ACCOUNTABLE_DB` to a temporary file, and the Playwright web server uses different ports |
| Ports 5173 or 8000 are already taken | The app or the tests don't start | Use fixed ports for development and a separate pair for tests, and print a clear message if a port is busy |
| Fonts or other assets loaded from the internet | Breaks the no-internet rule (R-RUN-6) | Bundle the fonts with `@fontsource`. Run one end-to-end check with network requests outside localhost blocked. |
| The mockup brings in extras that the spec left out, such as global search or a user avatar | Scope creep and delay | Build to the spec. Mockup B is a visual guide, and the spec wins. |
| Brand colours fail contrast on small text | Fails R-Q-3 | Use the `-text` colour tokens for small text, and check contrast in Phase 7 |
| Charts or tables slow down with 500 records | Fails R-TBL-5 | Run a performance test with 500 of each record, generated in a test database |

---

## 4. Proof

The MVP is done when every item below passes, `npm test` is green, and the manual walk-through is signed off. Each test names the requirement IDs it covers.

### Backend unit and API tests (pytest)

These run with a temporary database and a fixed "today".

- **Validation:** a missing required field, a bad email or website, a negative value or a probability outside 0–100 each returns a 422 that names the field (R-DATA-1 to R-DATA-4, R-DATA-9).
- **Probabilities:**
  - A new deal takes its stage's probability unless one is given.
  - A stage change replaces a probability set by hand.
  - A change that keeps the same stage leaves a hand-set probability alone.

  (R-DATA-7)
- **Closing a deal:** a move to Won or Lost sets the close date to today when it was empty or in the future, and keeps a past date (R-DATA-8).
- **Stage changes:** a change of stage through edit or move writes exactly one stage change, and a move within a column writes none (R-DATA-5, R-PIPE-3, R-PIPE-4).
- **Deleting an organization:** clears the organization on its contacts and deals, and keeps them (R-DEL-3).
- **Deleting a contact:** deletes their activities, clears them as main contact on their deals, and keeps those deals and the deals' activities (R-DEL-4).
- **Deleting a deal:** deletes its activities and stage changes (R-DEL-5). Deleting an activity deletes only that activity (R-DEL-6).
- **Delete impact:** the counts match what the delete then does (R-DEL-2).
- **Positions:** a move to the top, bottom or between two cards gives the right order, and 50 moves into the same gap trigger renumbering with the order kept (R-PIPE-4).
- **Moving a deal:** an unknown deal or stage is refused, and the response matches the stored deal (R-PIPE-3, R-PIPE-6).
- **Late deals:** a deal is late only when it's open and its close date is before today (R-TBL-8).
- **Task status:** a follow-up is overdue, due today or upcoming by its date, and a done task is no longer a task (R-ACT-2, R-ACT-3).
- **Contact timeline:** has the contact's activities plus the activities and stage changes of their deals, newest first. Deal timeline: has its activities and stage changes (R-REC-4, R-ACT-4).
- **Dashboard:** on a small hand-built dataset, check every figure:
  - Open value, expected revenue, revenue won this month and overdue count (R-DASH-1).
  - Twelve months of revenue and deal counts, with won deals in the month of their close date (R-DASH-2).
  - Value and count by open stage (R-DASH-3).
  - The funnel, including a lost deal counted up to its furthest stage (R-DASH-4).
  - The ten latest entries (R-DASH-5).
  - The follow-up groups (R-DASH-6).
- **Seed:**
  - It has the record counts and coverage required: every status, every stage, at least 4 late deals, follow-ups overdue, due today, upcoming and done, and won deals in most of the last 12 months (R-SEED-1 to R-SEED-5).
  - Its stage changes are consistent with each deal's current stage (R-SEED-4).
  - Running it twice gives the same data (R-SEED-6).
  - It uses only example domains (R-SEED-7).
- **Seed command:** removes all data and loads the sample data (R-RUN-4). A new database is seeded on start (R-RUN-3).
- **Stages:** the stage list is exactly New, Qualified, Proposal, Negotiation, Won, Lost, in that order. Only Won and Lost are closed. The API refuses any other stage, and `/meta` returns the list in order (R-DATA-6).
- **Test isolation:** during a test run, the database path is the temporary one and never `data/accountable.db`. The real database file is unchanged after a full `npm test` (R-RUN-7).
- **Lists list everything:** with 500 of each record, the list endpoints return everything in one response and stay under 300 ms (R-TBL-5).

### Frontend unit tests (Vitest and Testing Library)

- **Money:** always shows the currency, as `$48,500`, with short forms such as `$1.6M` only where the spec allows (spec 3.2).
- **Dates:** `12 Mar 2026`, "Today", "Yesterday", "3 days overdue" and "1 day overdue" (spec 3.2, R-ACT-2).
- **Pipeline totals:** board and column value and expected revenue before and after a move between columns and within a column, and after a rollback (R-PIPE-5, R-PIPE-6).
- **Data table:** search ignores case and matches any visible column, clicking a heading sorts and a second click reverses, and the empty and no-results messages show (R-TBL-1, R-TBL-2, R-TBL-6).
- **Contact status filter:** counts and filtering are correct (R-TBL-7).
- **Forms:**
  - The required-field and format messages show next to the right field.
  - Choosing a stage fills in its probability.
  - The "Done" checkbox shows only when there's a follow-up date.

  (R-DATA-9, R-DATA-7, R-ACT-1)
- **Delete dialog:** shows the record name and the linked-record sentence with counts for each kind of record (R-DEL-1, R-DEL-2).
- **Dashboard summary sentence:** correct wording for none, one and several deals won and tasks due, with no exclamation marks (spec 3.4).
- **Badges and late display:** late deals get the Late badge and Raspberry date; stage and status badges use the right colours (R-TBL-8, R-PIPE-2).
- **Loading and error states:** skeletons show while loading, and the error panel's "Try again" fetches again (R-Q-5).
- **Card filter:** hides cards that don't match, while the totals stay the same (R-PIPE-8).

### End-to-end tests (Playwright Test, installed Chrome, own database)

Every test fails if the browser console logs an error (R-Q-4).

1. **First start:** the app is started the same way `npm run dev` starts it, and the URL it prints opens the Dashboard. Every section shows sample data (R-RUN-1, R-RUN-2, R-RUN-3, success criterion 1).
2. **Organizations:** add, search, sort, edit and delete. Deleting asks first, and Cancel keeps the record. After the delete, its contacts and deals still exist with no organization (R-TBL-1 to R-TBL-4, R-DEL-1 to R-DEL-3).
3. **Contacts:**
   - Add a lead, a qualified contact and a customer.
   - The status filter shows the right ones.
   - Edit a contact, then delete one with deals and activities. The deals stay with no main contact, and the contact's activities are gone.

   (R-TBL-7, R-DEL-4)
4. **Deals:**
   - Add, search, sort, edit and delete.
   - Late deals show the Late badge.
   - Deleting a deal removes its timeline.

   (R-TBL-8, R-DEL-5)
5. **Changes survive:** after adds and edits, a page refresh and a restart of the backend both still show the changes (R-RUN-5, success criterion 2).
6. **Record pages:**
   - An organization shows its contacts and deals, a contact shows their organization, deals and timeline, and a deal shows its links and timeline.
   - Each link opens the right page.

   (R-REC-1 to R-REC-3, R-REC-6)
7. **Activities:**
   - Log a call with a follow-up on a contact. It appears at the top of the timeline and on the dashboard.
   - Log one on a deal. It also appears on the main contact's timeline.
   - Edit and delete an activity.
   - Mark a task done from the timeline and from the dashboard, and it leaves the follow-ups list.

   (R-REC-4, R-REC-5, R-ACT-1 to R-ACT-3, success criterion 5)
8. **Pipeline, moving between columns:**
   - Drag a card to another column. The column and board totals change at once.
   - After a refresh it's still there with the new stage's probability, which the Deals table shows too.
   - "Moved from X to Y" appears in the deal's timeline and in recent activity.

   (R-PIPE-3, R-PIPE-5, R-PIPE-6, R-ACT-4, success criterion 4)
9. **Pipeline, moving within a column:** drag a card higher and lower in its column. After a refresh it's where it was dropped, and no stage change was written (R-PIPE-4).
10. **Pipeline, layout, adding and filtering:** the board shows one column per stage in stage order, with Won and Lost folded at the end. "Add deal" in a column creates a deal at that stage, at the top. The filter hides cards that don't match, and late cards stand out (R-PIPE-1, R-DATA-6, R-PIPE-7, R-PIPE-8, R-PIPE-2).
11. **Pipeline, Won and Lost:**
    - Drop a card on the folded Won column, and the dashboard's revenue this month and the charts go up.
    - Open the Lost panel and drag a deal back to an open column.

    (R-PIPE-9, R-DATA-8, success criterion 6)
12. **Dashboard figures:** the headline figures, the stage values and the follow-up counts match the API's numbers. The charts show 12 months, and their tooltips appear on hover and on keyboard focus (R-DASH-1 to R-DASH-7).
13. **Reset:** after changes, running the seed brings back the sample data (R-RUN-4).
14. **Keyboard:**
    - Add a contact and delete a deal using only the keyboard.
    - Dialogs trap focus and close with Escape.
    - The focus ring is visible.

    (R-Q-2)
15. **No internet:** with every request outside localhost blocked, every page loads, fonts included (R-RUN-6).
16. **Errors:** with the backend stopped, pages show the error panel, and "Try again" recovers once it's back (R-Q-5).

### Manual proof

- Walk through every section and every action in a real Chrome window, and then in Edge, as a salesperson would, checking each screen by eye against mockup B and the brand. Keep the console open (R-Q-1, R-Q-6, success criteria 7 and 8).
- Check the contrast of text and badges with the browser's accessibility tools (R-Q-3).
- Start from scratch on a clean checkout using only the commands in `docs/STATUS.md`, on Windows and on a Mac or Linux machine (R-RUN-1, success criterion 1).
- Record the result and any follow-ups in `docs/STATUS.md`.

### Traceability

Every spec ID, the phases that deliver it and the tests that prove it.

**How the table is checked:** list every ID in the spec's requirement tables (lines starting `| R-`), and every ID named in this section's tests, with ranges such as "R-DEL-1 to R-DEL-3" expanded. Any spec ID missing from the tests is a gap. Run this check whenever the spec changes, and again in Phase 7. On 2026-12-01 it found four gaps: R-RUN-1, R-RUN-7, R-DATA-6 and R-PIPE-1. Tests for all four are now listed above.

**Key:** B = backend tests, F = frontend unit tests, E*n* = end-to-end scenario *n*, M = manual proof.

| Spec ID | Requirement (short) | Phases | Proof |
|---|---|---|---|
| R-RUN-1 | `npm run dev` starts both, on every OS | 0, 7 | E1, M |
| R-RUN-2 | Opens on the Dashboard | 0, 6 | E1 |
| R-RUN-3 | New database created and seeded | 1 | B, E1 |
| R-RUN-4 | `npm run seed` resets | 1 | B, E13 |
| R-RUN-5 | Changes survive refresh and restart | 2, 3 | E5 |
| R-RUN-6 | No internet needed | 0, 7 | E15 |
| R-RUN-7 | Tests use their own database | 0 | B |
| R-DATA-1 | Organization fields | 1, 2 | B |
| R-DATA-2 | Contact fields | 1, 2 | B |
| R-DATA-3 | Deal fields | 1, 2 | B |
| R-DATA-4 | Activity fields | 1, 2 | B |
| R-DATA-5 | Stage changes written by the system | 1, 2 | B |
| R-DATA-6 | Fixed stages in order | 1, 5 | B, E10 |
| R-DATA-7 | Stage probabilities | 1, 3 | B, F |
| R-DATA-8 | Close date on Won or Lost | 1, 5 | B, E11 |
| R-DATA-9 | Validation | 2, 3 | B, F |
| R-DEL-1 | Delete asks first | 3 | F, E2 |
| R-DEL-2 | Linked-record wording | 2, 3 | B, F, E2 |
| R-DEL-3 | Organization delete | 1, 2 | B, E2 |
| R-DEL-4 | Contact delete | 1, 2 | B, E3 |
| R-DEL-5 | Deal delete | 1, 2 | B, E4 |
| R-DEL-6 | Activity delete | 2, 4 | B |
| R-TBL-1 | Search | 3 | F, E2 |
| R-TBL-2 | Sort | 3 | F, E2 |
| R-TBL-3 | Add | 3 | E2 |
| R-TBL-4 | Edit, delete, open a row | 3 | E2 |
| R-TBL-5 | 500 rows, no paging | 2, 3 | B |
| R-TBL-6 | Empty and no-results states | 3 | F |
| R-TBL-7 | Contact status filter | 3 | F, E3 |
| R-TBL-8 | Late deals marked | 2, 3 | B, F, E4 |
| R-REC-1 | Organization page | 4 | E6 |
| R-REC-2 | Contact page | 4 | E6 |
| R-REC-3 | Deal page | 4 | E6 |
| R-REC-4 | Timeline contents and order | 2, 4 | B, E7 |
| R-REC-5 | Log, edit, delete activities | 4 | E7 |
| R-REC-6 | Edit and delete from a record page | 4 | E6 |
| R-PIPE-1 | One column per stage, in order | 5 | E10 |
| R-PIPE-2 | Card contents, late cards | 5 | F, E10 |
| R-PIPE-3 | Drag between columns changes the stage | 2, 5 | B, E8 |
| R-PIPE-4 | Drop anywhere, place kept | 1, 5 | B, E9 |
| R-PIPE-5 | Board and column totals | 5 | F, E8 |
| R-PIPE-6 | Instant totals, rollback | 2, 5 | B, F, E8 |
| R-PIPE-7 | Add deal in a column | 5 | E10 |
| R-PIPE-8 | Card filter | 5 | F, E10 |
| R-PIPE-9 | Folded Won and Lost columns | 5 | E11 |
| R-ACT-1 | Activity form | 4 | F, E7 |
| R-ACT-2 | Overdue, today, upcoming | 1, 4 | B, F, E7 |
| R-ACT-3 | Mark done | 2, 4, 6 | B, E7 |
| R-ACT-4 | Stage change entries | 2, 4, 6 | B, E8 |
| R-DASH-1 | Headline figures | 2, 6 | B, E12 |
| R-DASH-2 | 12-month charts | 2, 6 | B, E12 |
| R-DASH-3 | Pipeline visual | 2, 6 | B, E12 |
| R-DASH-4 | Sales funnel | 2, 6 | B, E12 |
| R-DASH-5 | Recent activity | 2, 6 | B, E12 |
| R-DASH-6 | Follow-ups, two views | 2, 6 | B, E12 |
| R-DASH-7 | Figures worked out on each load | 2, 6 | E12 |
| R-SEED-1 | Record counts | 1 | B |
| R-SEED-2 | Won and lost over 12 months | 1 | B |
| R-SEED-3 | Upcoming and late deals | 1 | B |
| R-SEED-4 | Stage history fits | 1 | B |
| R-SEED-5 | Follow-ups in every state | 1 | B |
| R-SEED-6 | Relative dates, deterministic | 1 | B |
| R-SEED-7 | Made-up names, example domains | 1 | B |
| R-Q-1 | Chrome and Edge, 1280 px and up | 7 | M |
| R-Q-2 | Keyboard and focus | 3, 7 | E14 |
| R-Q-3 | AA contrast | 0, 7 | M |
| R-Q-4 | No console errors | 7 | every E test |
| R-Q-5 | Loading and error states | 3, 7 | F, E16 |
| R-Q-6 | Manual walk-through | 7 | M |
