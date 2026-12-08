# Plan: Sign-in, search and user menu

Implementation plan for [`docs/changes/multi-user/intent.md`](intent.md) and [`docs/spec.md`](../../spec.md).

### Dependency case

Per `intent.md` ("No new dependencies unless the plan makes the case for one"), this change adds four mature packages rather than hand-rolling database drivers, cryptography, or session refresh logic:

- `psycopg[binary]` (backend runtime): required SQLAlchemy dialect driver for Postgres on Supabase.
- `pyjwt[crypto]` (backend runtime): audited JWT verification for Supabase JWKS (`ES256`/`RS256`) and HMAC (`HS256`) tokens.
- `httpx` (moved from backend dev to runtime): HTTP client with timeouts to fetch Supabase JWKS keys cleanly.
- `@supabase/supabase-js` (frontend): official Supabase Auth client handling email/password sign-in, session persistence, and automatic token refresh.

Schema migrations use a lightweight SQLAlchemy Core runner (`backend/app/migrations.py`) and `.env` loading uses a small standard-library helper, avoiding `alembic` and `python-dotenv`.

---

## Files that change

Each file below belongs to **exactly one part**, so different agents can build parts without two of them editing the same file.

### Part 1: Dependencies, environment and Render deployment (Phase 1)

- `pyproject.toml` (modify): add `psycopg[binary]`, `pyjwt[crypto]`, and `httpx` to runtime dependencies.
- `uv.lock` (modify): lock updated Python dependencies.
- `frontend/package.json` (modify): add `@supabase/supabase-js` to dependencies.
- `package-lock.json` (modify): lock updated frontend dependency.
- `render.yaml` (new): single free-tier Render web service building frontend + backend, running `uvicorn app.main:app`, health-checking `/api/health`, and declaring `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` with `sync: false` (entered in Render, never committed).
- `.env.example` (new): non-secret template documenting `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY`.

### Part 2: Backend database, migrations, auth core, seed and server bootstrap (Phase 1)

- `backend/app/db.py` (modify): load `.env` when present; use Postgres via `DATABASE_URL` when set or SQLite (`ACCOUNTABLE_DB` / `data/accountable.db`) otherwise; attach SQLite `PRAGMA foreign_keys=ON` listener only to SQLite engines; add `created_by_id`, `created_by_name`, `updated_by_id`, `updated_by_name` (`server_default="Sample data"`) to `organizations`, `contacts`, `deals`, `activities`, and `changed_by_id`, `changed_by_name` (`server_default="Sample data"`) to `stage_changes`.
- `backend/app/migrations.py` (new): idempotent forward migration runner tracking `schema_migrations` and adding attribution columns/indexes safely on both Postgres and SQLite.
- `backend/app/auth.py` (new): `CurrentUser` model, `display_name_for(claims)` (`user_metadata.full_name` falling back to email local part), `require_user` FastAPI dependency verifying Supabase JWKS/HS256 bearer tokens (or offline test tokens when `ACCOUNTABLE_TEST_MODE=1`), and test token signing helper.
- `backend/app/routes/auth.py` (new): `GET /auth/config` returning `{supabase_url, supabase_publishable_key, test_mode}`, and `POST /test/login` (registered only when `ACCOUNTABLE_TEST_MODE=1`).
- `backend/app/errors.py` (modify): standardize `401` JSON error responses alongside `404` and `422`.
- `backend/app/seed.py` (modify): stamp `"Sample data"` attribution on seeded rows; reset data cleanly on both Postgres and SQLite without dropping migration tracking.
- `backend/app/main.py` (modify): run startup migrations and seed-if-empty check in lifespan; mount routers via `backend/app/routes/__init__.py` with `require_user` enforcing `401` on protected routes while keeping `/api/health`, `/api/auth/config`, and `/api/test/*` accessible; serve built `frontend/dist` static files and SPA fallback for non-`/api/*` routes.

### Part 3: Backend attribution on queries and existing routes (Phase 1)

- `backend/app/queries.py` (modify): select and return attribution fields in `DEAL_QUERY`, `CONTACT_QUERY`, `ACTIVITY_QUERY`, `STAGE_QUERY`, `activity_entry`, and `stage_entry`.
- `backend/app/routes/organizations.py` (modify): stamp `created_by_*` and `updated_by_*` from `CurrentUser` on `POST` and `PUT`.
- `backend/app/routes/contacts.py` (modify): stamp `created_by_*` and `updated_by_*` from `CurrentUser` on `POST` and `PUT`.
- `backend/app/routes/deals.py` (modify): stamp `created_by_*` / `updated_by_*` on deal `POST`/`PUT`/`move` and `changed_by_*` on `stage_changes` inserts from `CurrentUser`.
- `backend/app/routes/activities.py` (modify): stamp `created_by_*` / `updated_by_*` from `CurrentUser` on `POST`, `PUT`, and `POST /activities/{id}/done`.
- `backend/app/routes/dashboard.py` (modify): ensure protected access and pass through attribution on `recent` timeline entries.
- `backend/app/routes/meta.py` (modify): ensure protected access via router auth dependency.

### Part 4: Frontend API client, auth session and Sign-in screen (Phase 1)

- `frontend/src/api/types.ts` (modify): add `created_by_name`, `updated_by_name` (`changed_by_name` / `author_name`) to `Organization`, `Contact`, `Deal`, `TimelineEntry`, plus `AuthConfig`, `AuthUser`, and `SearchResults` types.
- `frontend/src/api/client.ts` (modify): attach `Authorization: Bearer <token>` on API requests and invoke an unauthorized (`401`) handler to clear stale sessions.
- `frontend/src/auth/auth.tsx` (new): `AuthProvider` and `useAuth` fetching `/api/auth/config`, managing Supabase Auth sessions in normal mode or `/api/test/login` in test mode, computing display name (`full_name` -> email local part) and two-letter initials, and exposing `signIn` / `signOut`.
- `frontend/src/pages/SignIn.tsx` (new): brand-styled Sign-in card on `--page` with Accountable wordmark, Instrument Serif subtitle, email and password fields, Sea Green `"Sign in"` button, inline `--raspberry-text` validation/auth errors, and no sign-up links.
- `frontend/src/pages/SignIn.css` (new): Sign-in layout styles using `tokens.css` custom properties.
- `frontend/src/App.tsx` (modify): wrap app in `AuthProvider`, render `<SignIn />` when signed out, and render `<TopBar />` + authenticated routes when signed in.

### Part 5: Frontend record and timeline attribution UI (Phase 1)

- `frontend/src/pages/OrganizationPage.tsx` (modify): show `"Added by"` and `"Last changed by"` facts in the header panel.
- `frontend/src/pages/ContactPage.tsx` (modify): show `"Added by"` and `"Last changed by"` facts in the header panel.
- `frontend/src/pages/DealPage.tsx` (modify): show `"Added by"` and `"Last changed by"` facts in the header panel.
- `frontend/src/components/Timeline.tsx` (modify): show who added each activity and stage change in `--muted` metadata.
- `frontend/src/components/RecentActivityPanel.tsx` (modify): show author name alongside record link and timestamp on Dashboard's Recent activity feed.

### Part 6: Backend and Frontend Global Search (Phase 2)

- `backend/app/routes/search.py` (new): `GET /search?q=...` returning `{organizations, contacts, deals}` matched case-insensitively on `name` via SQLAlchemy `.ilike()` / `func.lower()` (identical behavior on SQLite and Postgres).
- `backend/app/routes/__init__.py` (modify): export `ALL_ROUTERS` including `auth`, existing domain routers, and `search` so `main.py` mounts all routers without editing `main.py`.
- `frontend/src/api/hooks.ts` (modify): add `useSearch(query)` TanStack Query hook.
- `frontend/src/components/GlobalSearch.tsx` (new): top-bar search input with debounced `useSearch`, live grouped dropdown (`Organizations`, `Contacts`, `Deals`, or `"No matches"`), keyboard ArrowUp/ArrowDown/Enter/Escape handling, and navigation to the chosen record page.
- `frontend/src/components/GlobalSearch.css` (new): search box and dropdown styles using `tokens.css` custom properties.

### Part 7: Frontend User menu, theme and TopBar shell (Phase 3)

- `frontend/src/theme/theme.tsx` (modify): extend `Theme` to `'light' | 'dark' | 'system'`, resolve `'system'` via `window.matchMedia('(prefers-color-scheme: dark)')` with a live change listener, persist choice in `localStorage`, and default to `'light'` when unset.
- `frontend/src/components/UserMenu.tsx` (new): initials button opening a Radix dropdown with user display name, muted email, `Light` / `Dark` / `System` theme selector, and `Sign out`.
- `frontend/src/components/UserMenu.css` (new): initials trigger and dropdown menu styles using `tokens.css` custom properties.
- `frontend/src/components/TopBar.tsx` (modify): replace the old dark-mode icon toggle with `<GlobalSearch />` and `<UserMenu />`.
- `frontend/src/theme/global.css` (modify): adjust `.topbar-in` spacing for tabs + search + user menu and `.facts` spacing if needed.

### Part 8: Backend unit and API tests (Phases 1–3)

- `backend/tests/conftest.py` (modify): make default `client` fixture send valid test bearer headers (`ACCOUNTABLE_TEST_MODE=1`) and expose an `anon_client` fixture without auth headers.
- `backend/tests/test_auth.py` (new): JWT verification (`HS256` & mocked JWKS), `401` enforcement across routes, public `/health` and `/auth/config`, `/test/login`, display name and initials edge cases.
- `backend/tests/test_attribution.py` (new): `created_by_*`, `updated_by_*`, and `changed_by_*` stamping from verified token (ignoring spoofed body fields) across organizations, contacts, deals, moves, and activities.
- `backend/tests/test_migrations.py` (new): idempotent startup migrations on empty and pre-migration schemas.
- `backend/tests/test_search.py` (new): `GET /search` case-insensitive substring matching across organizations, contacts, and deals, empty queries, and ordering.
- `backend/tests/test_seed.py` (modify): verify `"Sample data"` attribution on seeded rows and startup seeding behavior.

### Part 9: Frontend unit tests (Phases 1–3)

- `frontend/src/api/api.test.tsx` (modify): bearer header injection, `401` callback handling, and `useSearch` hook.
- `frontend/src/auth/auth.test.tsx` (new): `AuthProvider` config loading, test-mode sign-in/sign-out, display name and initials derivation.
- `frontend/src/pages/SignIn.test.tsx` (new): form validation, credential error display, and sign-in submission.
- `frontend/src/components/GlobalSearch.test.tsx` (new): live grouped results, empty state `"No matches"`, keyboard navigation, Escape close, and route navigation.
- `frontend/src/components/UserMenu.test.tsx` (new): initials display, name/email, `Light`/`Dark`/`System` selection, and `Sign out`.
- `frontend/src/components/TopBar.test.tsx` (modify): verify tabs, global search box, and user menu initials trigger.
- `frontend/src/theme/theme.test.tsx` (modify): test `Light`, `Dark`, `System` modes, `matchMedia` listener updates, and `localStorage` persistence.
- `frontend/src/components/Timeline.test.tsx` (modify): include attribution fields in mocks and assert author display.
- `frontend/src/lib/pipeline.test.ts` (modify): include attribution fields in `Deal` mock factory.
- `frontend/src/pages/Contacts.test.ts` (modify): include attribution fields in `Contact` mock array.
- `frontend/src/pages/Dashboard.test.tsx` (modify): include attribution fields in `TimelineEntry` mocks and verify Recent activity author display.
- `frontend/src/pages/Pages.test.tsx` (modify): include attribution fields in mocks, verify `"Added by"` / `"Last changed by"` on record pages, and verify signed-out `<SignIn />` gating in `App`.
- `frontend/src/pages/Pipeline.test.tsx` (modify): include attribution fields in `SAMPLE_DEALS` mocks.

### Part 10: End-to-end Playwright suite (Phases 1–3)

- `playwright.config.ts` (modify): ensure `ACCOUNTABLE_TEST_MODE=1` and test auth environment variables are set for the isolated E2E server.
- `e2e/fixtures.ts` (modify): sign in via offline test mode after `/api/test/reset` for default `page`, and provide a `signedOutPage` fixture for auth E2E tests.
- `e2e/auth.spec.ts` (new): signed-out redirect to Sign-in on all routes, `401` API refusal, invalid credentials error, sign-in, attribution visible on created/edited records and activities, and sign-out.
- `e2e/search.spec.ts` (new): top-bar search finding organizations, contacts, and deals by partial name in any case, and opening each record page.
- `e2e/dark-mode.spec.ts` (modify): switch between `Light`, `Dark`, and `System` (with `page.emulateMedia({ colorScheme: 'dark' })`) via the user menu and verify persistence across reloads.

---

## Order of work

### Phase 1: Sign-in, Postgres/migrations, attribution, and Render deployment

1. **Dependencies & deployment config (Part 1)**: update `pyproject.toml`/`uv.lock` and `frontend/package.json`/`package-lock.json`; add `.env.example` and `render.yaml`.
2. **Backend core (Part 2 & Part 3)**:
   - Update `db.py` for Postgres/SQLite dual support, `.env` loading, and attribution columns; create `migrations.py` and `auth.py` + `routes/auth.py`; update `errors.py`, `seed.py`, and `main.py` (with `routes/__init__.py` exporting the Phase 1 routers initially or discovering route modules cleanly).
   - Update `queries.py` and `organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py`, `meta.py` to stamp and return attribution from `CurrentUser`.
3. **Frontend Sign-in & attribution UI (Part 4 & Part 5)**:
   - Update `types.ts` and `client.ts`; build `auth.tsx`, `SignIn.tsx`, `SignIn.css`, and route gating in `App.tsx`.
   - Display `"Added by"` and `"Last changed by"` on `OrganizationPage.tsx`, `ContactPage.tsx`, `DealPage.tsx`, and entry authors in `Timeline.tsx` and `RecentActivityPanel.tsx`.
4. **Phase 1 verification**: write and run Part 8 auth/attribution/migration/seed tests, Part 9 auth/SignIn/attribution unit tests, and `e2e/auth.spec.ts` (`npm run check:quick`).

### Phase 2: Global search

1. **Search backend & component (Part 6)**:
   - Add `backend/app/routes/search.py` (`GET /search?q=...`) and register it in `backend/app/routes/__init__.py`.
   - Add `useSearch` in `frontend/src/api/hooks.ts` and build `GlobalSearch.tsx` + `GlobalSearch.css`.
2. **Phase 2 verification**: write and run `backend/tests/test_search.py` and `frontend/src/components/GlobalSearch.test.tsx` (testing standalone component, keyboard navigation, and case-insensitive matching).

### Phase 3: User menu, theme and final verification

1. **Theme, User menu & TopBar shell (Part 7)**:
   - Extend `frontend/src/theme/theme.tsx` for `Light` / `Dark` / `System`.
   - Build `UserMenu.tsx` + `UserMenu.css` and update `TopBar.tsx` + `global.css` to mount `<GlobalSearch />` and `<UserMenu />` in place of the old theme button.
2. **Phase 3 tests & full release checks (Parts 8–10)**:
   - Update `TopBar.test.tsx`, `theme.test.tsx`, and add `UserMenu.test.tsx`.
   - Update `e2e/fixtures.ts`, `e2e/dark-mode.spec.ts`, and add `e2e/search.spec.ts`.
   - Run full `npm run check`, run `ui-check` across all screens, and verify the built production bundle served by FastAPI locally against Supabase (matching Render's start command).

---

## Risks

1. **Offline test parity vs. Supabase Auth**: Supabase tokens may use `ES256` (JWKS) or `HS256`, while CI and `npm run check` run offline with no Supabase secrets.
   - *Mitigation*: `auth.py` verifies against `{SUPABASE_URL}/auth/v1/.well-known/jwks.json` (cached in memory) in normal mode, and accepts locally signed test JWTs only when `ACCOUNTABLE_TEST_MODE=1`.
2. **Reading other users' names without a service-role key**: `.env` omits Supabase's service-role key, so the backend cannot look up arbitrary user UUIDs via Supabase Admin APIs.
   - *Mitigation*: persist display name snapshots (`created_by_name`, `updated_by_name`, `changed_by_name`) from the verified JWT on each write. Trade-off: historical records retain the name active when written rather than updating retroactively if `full_name` changes later.
3. **SQLite vs. Postgres query and seeding differences**: SQLite `LIKE` is case-insensitive for ASCII while Postgres `LIKE` is case-sensitive; `drop_tables()` / `create_tables()` in `seed.py` can fail or clear migration metadata on Postgres.
   - *Mitigation*: use SQLAlchemy `.ilike()` / `func.lower()` for search, delete rows in dependency order inside `seed.py`, and test migration idempotency explicitly.
4. **Render free-tier cold starts and Supabase IPv4 reachability**: Render free web services spin down after inactivity and may fail to connect to Supabase's direct IPv6-only DB host; slow migrations could time out Render's health check.
   - *Mitigation*: document Supabase's IPv4-compatible connection pooler for `DATABASE_URL` in `.env.example`, keep `migrations.py` fast and idempotent, keep `/api/health` and `/api/auth/config` unauthenticated, and seed on startup only when tables are empty on first boot.
5. **Runtime config in pre-built frontend assets**: Vite bakes `VITE_*` variables at build time, before Render injects runtime env vars or when CI builds without `.env`.
   - *Mitigation*: fetch public `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `test_mode` at runtime from `GET /api/auth/config`.
6. **Lint complexity limits and `<1 s` unit test speed**: Ruff and ESLint enforce max cyclomatic complexity 15; unit tests must stay under 1 second each.
   - *Mitigation*: decompose `auth.py`, `GlobalSearch.tsx`, and `UserMenu.tsx` into small helpers, and keep unit tests in-memory/mocked with no network calls.

---

## Proof

All automated checks run offline with temporary SQLite databases and `ACCOUNTABLE_TEST_MODE=1`, requiring no Supabase connection or CI secrets; every unit test must complete in under 1 second.

### Backend unit and API tests (`uv run pytest`)

- `backend/tests/test_auth.py`:
  - Protected endpoints (`/organizations`, `/contacts`, `/deals`, `/activities`, `/dashboard`, `/meta`, `/search`) return `401` without a token or with an invalid/expired token.
  - `GET /health` and `GET /auth/config` succeed without authentication; `/auth/config` never exposes secrets or database URLs.
  - `POST /test/login` works when `ACCOUNTABLE_TEST_MODE=1` and is unavailable otherwise.
  - Display name extraction uses `full_name` when present and non-empty, falling back to email local part (`alex@example.com` → `alex`).
- `backend/tests/test_attribution.py`:
  - Creating and updating organizations, contacts, deals, pipeline moves (`stage_changes`), and activities stamps `created_by_*`, `updated_by_*`, and `changed_by_*` from the verified token.
  - Request body fields attempting to spoof author fields are ignored.
  - Switching users updates `updated_by_*` while preserving `created_by_*`.
- `backend/tests/test_migrations.py`:
  - Startup migration creates/upgrades schema cleanly and is idempotent across repeated startups.
- `backend/tests/test_search.py`:
  - `GET /search?q=...` returns matching organizations, contacts, and deals grouped by kind, ignoring case for substrings anywhere in the name, and returns empty lists for blank or unmatched queries.
- `backend/tests/test_seed.py` + existing `backend/tests/test_*.py`:
  - Seeded records carry `"Sample data"` attribution; all existing CRUD, cascade, pipeline, timeline, dashboard, isolation, and 500-row performance tests continue to pass under authenticated test client fixtures with ≥80% coverage.

### Frontend unit tests (`npm run test --workspace frontend`)

- `frontend/src/api/api.test.tsx`: attaches bearer token to requests, triggers unauthorized handler on `401`, and exercises `useSearch`.
- `frontend/src/auth/auth.test.tsx`: loads `/api/auth/config`, signs in and out in test mode, derives display name and initials (`"Alex Rivera"` → `"AR"`, `"alex@example.com"` → `"AL"`).
- `frontend/src/pages/SignIn.test.tsx`: validates required email/password, displays inline `"Invalid email or password."` error on failure, and calls `signIn`.
- `frontend/src/components/GlobalSearch.test.tsx`: renders grouped Organizations, Contacts, and Deals results, displays `"No matches"` when empty, supports Arrow/Enter keyboard selection and Escape dismissal, and navigates to the selected record route.
- `frontend/src/components/UserMenu.test.tsx`: renders initials trigger, opens menu with name/email, switches theme between `Light`, `Dark`, and `System`, and triggers `Sign out`.
- `frontend/src/theme/theme.test.tsx`: defaults to `light`, persists `light`/`dark`/`system`, follows `matchMedia` (`prefers-color-scheme`) in `system` mode, and reacts to OS preference changes.
- `frontend/src/components/TopBar.test.tsx`, `Timeline.test.tsx`, `Pages.test.tsx`, `Dashboard.test.tsx`: verifies TopBar search + user menu layout, signed-out `<SignIn />` gate in `App`, `"Added by"` / `"Last changed by"` on record pages, and author display on timelines and Recent activity with ≥80% coverage.

### End-to-end Playwright tests (`npm run test:e2e`)

- `e2e/auth.spec.ts`:
  - Visiting `/`, `/pipeline`, `/deals`, `/contacts`, `/organizations` while signed out renders the Sign-in screen, and unauthenticated API calls return `401`.
  - Invalid sign-in shows an inline error; valid offline test-mode sign-in lands on Dashboard.
  - Creating and editing an organization, contact, deal, and activity displays the signed-in user's name on record pages and timelines; signing out returns to Sign-in.
- `e2e/search.spec.ts`:
  - Typing partial mixed-case text into the top-bar search box lists matching organizations, contacts, and deals grouped by type; clicking or pressing Enter opens each record page.
- `e2e/dark-mode.spec.ts`:
  - Opening the user menu switches between `Light`, `Dark`, and `System` (verified with `page.emulateMedia({ colorScheme: 'dark' })` and `'light'`), updates surfaces/charts/dialogs, and persists across reloads.
- Existing suites (`e2e/smoke.spec.ts`, `lists.spec.ts`, `pipeline.spec.ts`, `records-activities.spec.ts`, `dashboard-quality.spec.ts`):
  - All pass using the authenticated offline test fixture with zero browser console errors.

### Full quality & production smoke checks

- `npm run check`: passes formatting, ESLint, Ruff, `tsc -b`, `ty`, `gitleaks`, and all three test layers offline with or without Supabase settings in `.env`.
- `ui-check`: verifies Sign-in, Dashboard, Pipeline, list pages, record pages, Global Search, and User Menu in light and dark mode against the brand guidelines.
- Local Render-style production check: build frontend (`npm run build --workspace frontend`), start FastAPI serving `frontend/dist` with `.env` pointing to Supabase, confirm startup migrations, sign in with a Supabase user, verify search, attribution, and theme persistence.
