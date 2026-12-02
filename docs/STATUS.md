The project has not yet started.

- Intent clarified (2026-12-01): rules for deleting linked records, stage probabilities, required fields, the dashboard period, scale and browser targets added to `docs/intent.md`.
- Spec written (2026-12-01): `docs/spec.md` holds the MVP requirements (with IDs), architecture, data model, API, brand-based design and test plan.
- Mockups (2026-12-01): three designs (A, B and C) of the Dashboard and Pipeline in `docs/mockups/`, each page as HTML with a screenshot beside it.
- Design chosen (2026-12-01): mockup B. `docs/spec.md` section 3 now describes it, with R-PIPE-8 (card filter), R-PIPE-9 (folded Won and Lost columns) and a two-view follow-ups list (R-DASH-6).
- Plan written (2026-12-01): `docs/plan.md` lists the files that change, the work in eight phases (0–7), the risks, and the unit, end-to-end and manual proof.
- Plan traceability (2026-12-01): every phase in `docs/plan.md` lists the spec IDs it delivers. Tests were added for R-RUN-1, R-RUN-7, R-DATA-6 and R-PIPE-1, and a traceability table maps all 69 IDs to their phases and tests.
- Phase 0, foundations (2026-12-01): npm workspace and uv project, `npm run dev`, `npm test` (pytest, Vitest, Playwright) and `npm run seed`; FastAPI with a health route; the app shell with the top bar and five empty pages; brand tokens and bundled fonts. End-to-end tests run on ports 8100 and 5180 with their own database in the system temp folder.
- Phase 1, data and rules (2026-12-01): tables with foreign keys, cascades, set-null rules and check constraints; the rules module (stages, probabilities, close dates, late deals, task status, furthest stage, "today"); card positions with renumbering; a deterministic seed relative to today (12 organizations, 40 contacts, 39 deals, 113 activities). A new database is seeded on start, and `npm run seed` resets it.
- Phase 2, API (2026-12-01): create, read, update and delete for organizations, contacts, deals and activities, all validated (422 with `{field, message}`); delete impact, timelines, deal move, marking tasks done, `/meta` and `/dashboard`. 98 backend tests, including dashboard figures checked against a hand-worked dataset and lists of 500 records under 300 ms.
- Antigravity / Gemini workspace setup (2026-12-02): imported the `brand` skill from `.claude/skills/brand/SKILL.md` into `.agents/skills/brand/SKILL.md` and the `playwright` MCP server from `.mcp.json` into `.agents/mcp_config.json`.
- Phase 3, lists and forms (2026-12-02): added shared UI components (`Badge`, `QueryState`, `ConfirmDelete`, `DataTable`, `FormDialog`, `Combobox`), validated React Hook Form + Zod forms (`OrganizationForm`, `ContactForm`, `DealForm`, `ActivityForm`), `useDeleteFlow`, and list pages (`Organizations`, `Contacts` with status filter, `Deals`).
- Phase 4, record pages and activities (2026-12-02): added `OrganizationPage`, `ContactPage`, `DealPage`, and `Timeline` (grouped by day, stage-change badges, deal links on contact timelines, follow-up task status pills, mark done, edit/delete menu). Fixed `useDelete` query invalidation so deleting from a record page does not trigger a 404 refetch.
- Phase 5, pipeline (2026-12-02): added `Pipeline` with summary strip, four open columns, dnd-kit drag-and-drop between and within columns with optimistic totals and rollback, folded `Won` and `Lost` columns, `ClosedDealsPanel` (draggable back to open columns), per-column "Add deal", and card filter.
- Phase 6, dashboard (2026-12-02): added `Dashboard` with Midnight hero panel (dynamic summary sentence and four headline figures), `RevenueChart` (12-month area chart), `DealsWonChart` (12-month bar chart), `PipelineBreakdown`, `SalesFunnel`, `FollowUpsPanel` (Due now / Coming up with one-click mark done), and `RecentActivityPanel`.
- Phase 7, E2E suite and build verification (2026-12-02): added Playwright E2E specs (`lists.spec.ts`, `records-activities.spec.ts`, `pipeline.spec.ts`, `dashboard-quality.spec.ts`) covering all 16 proof scenarios. Verified 98 pytest tests, 34 Vitest tests, 12 Playwright Chrome E2E tests, and `tsc -b && vite build`. Manual visual walk-through in Chrome/Edge and Mac/Linux verification remain to be checked by hand.

## How to run

- Start backend and frontend together: `npm run dev` (opens on `http://localhost:5173`, API on `http://127.0.0.1:8000`)
- Run all tests: `npm test` (`test:api` + `test:web` + `test:e2e`; on Windows PowerShell if script execution policy blocks `npm`, use `npm.cmd`)
- Reset sample data: `npm run seed`
