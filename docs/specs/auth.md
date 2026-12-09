# Auth, Users and Attribution

## Requirements

### Authentication and sessions

| ID | Requirement |
|----|-------------|
| R-AUTH-1 | Every user signs in with an email and password via Supabase Auth. There is no self-service sign-up, password reset, magic link, or social sign-in; team members are added in the Supabase dashboard. |
| R-AUTH-2 | When signed out, every route shows the sign-in screen and every API route refuses with `401`, except the public health check (`GET /health`), runtime auth config (`GET /auth/config`), and test reset/login endpoints when `ACCOUNTABLE_TEST_MODE=1`. |
| R-AUTH-3 | The browser holds only the Supabase publishable key (`SUPABASE_PUBLISHABLE_KEY`). The backend verifies the bearer token on every protected request (via Supabase JWKS, or `SUPABASE_JWT_SECRET` for `HS256` tokens) and takes the user identity exclusively from the verified token, never from the request body or query parameters. |
| R-AUTH-4 | Every signed-in team member shares the same workspace data and can view, create, edit, move, and delete all organizations, contacts, deals, and activities (no roles or per-user data isolation). |

### User identity and menu

| ID | Requirement |
|----|-------------|
| R-AUTH-5 | A user's display name comes from Supabase user metadata `full_name` when present and non-empty, falling back to the local part of their email address (e.g. `alex@example.com` → `alex`). Initials come from the display name (first letters of the first two words, or the first two letters of a single word, in uppercase). |
| R-AUTH-6 | A user menu in the top bar, opened from the user's initials button, displays the user's name and email, the theme selector (`Light`, `Dark`, `System`), and `Sign out`. Signing out clears the session and returns to the sign-in screen. |

### Attribution

| ID | Requirement |
|----|-------------|
| R-AUTH-7 | Every organization, contact, deal, and activity records who added it and who last changed it. Record pages (organization, contact, and deal) display both who added the record and who last changed it. Timeline and activity entries display who added them. List tables and pipeline cards stay compact without author columns. Seeded sample records show `"Sample data"`. |

### Offline test authentication

| ID | Requirement |
|----|-------------|
| R-AUTH-8 | Automated tests (`npm run check`, `npm test`, E2E, and `ui-check`) run offline without touching Supabase or requiring real user credentials. When `ACCOUNTABLE_TEST_MODE=1` (with optional `ACCOUNTABLE_TEST_JWT_SECRET` and `ACCOUNTABLE_TEST_PASSWORD` overrides), a test-only sign-in path allows tests to start signed out, sign in with a test user, verify `401` enforcement when signed out, test attribution, and sign out. |

## Design

- **Sign-in screen**: Centred `--panel` card (max width 400 px, 12 px radius, no outline, `--shadow`, 24 px+ padding) on the `--page` background (`#F0F4F5` light / `#04232E` dark). Shows the Accountable wordmark (Sea Green circle with Midnight dot and Instrument Sans semibold title), a short Instrument Serif subtitle, email and password fields (`--input-bg`, 8 px radius), and a full-width Sea Green (`--sea-green`) `"Sign in"` button with Midnight (`--midnight`) text. Invalid credentials or missing fields show an inline `--raspberry-text` message (`"Invalid email or password."`). No sign-up or forgot-password links, and no exclamation marks.
- **User menu**: Initials button on the far right of the top bar opens a Radix dropdown (`--panel`, `--r-panel`, `--shadow-lift`) with the user's display name and `--muted` email, a three-way `Theme` selector (`Light`, `Dark`, `System`), and a `"Sign out"` action.
- **Attribution**: Record page header facts include `"Added by"` and `"Last changed by"` in `--muted` / `--ink` text. Timeline and activity entries show the author's display name in `--muted` metadata alongside the timestamp.

## Database

Attribution columns added to `organizations`, `contacts`, `deals`, and `activities` (and `changed_by_id`, `changed_by_name` on `stage_changes`):

| Column | Type / Notes |
|--------|--------------|
| `created_by_id` | Text (Supabase user ID, nullable for `"Sample data"`) |
| `created_by_name` | Text (required; display name snapshot, `"Sample data"` for seeded rows) |
| `updated_by_id` | Text (Supabase user ID, nullable for `"Sample data"`) |
| `updated_by_name` | Text (required; display name snapshot, `"Sample data"` for seeded rows) |

## API

| Method and path | Auth | What it does |
|-----------------|------|--------------|
| `GET /auth/config` | Public | Returns `{supabase_url, supabase_publishable_key, test_mode}` so the served SPA can initialize auth without build-time env vars |
| `POST /test/login` | Public (`ACCOUNTABLE_TEST_MODE=1` only) | Issues a signed test token for offline E2E and `ui-check` runs |
| All other entity, search, pipeline, and dashboard endpoints | Bearer JWT required | Verifies the token, extracts user ID and display name, stamps `created_by_*` / `updated_by_*` on writes, and returns `401` when missing or invalid |
