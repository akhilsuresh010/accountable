# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: **read this first** — short summary of the whole product and index to the area spec files in `docs/specs/`. Read `docs/spec.md` first, then only the area files in `docs/specs/` that the current change touches.
- `docs/TECH_STACK.md`: the technology stack and test layers.
- `docs/STATUS.md`: what's done so far and how to run the app.
- `docs/Review.md`: review policy used before merging.
- `docs/IMPROVE.md`: follow this at Deploy, after the review fixes and before the merge.
- `docs/changes/<branch name>/`: each change has its own folder holding its `intent.md` and `plan.md`. **Only read the current branch's change folder** (do not read other change folders).

## Commands

- `npm run check`: runs all checks across the repo (`prettier --check`, `eslint`, `ruff format --check`, `ruff check`, `tsc -b`, `ty check`, `gitleaks`, and `npm test` with ≥80% unit test coverage) and fails if any fail. On Windows PowerShell if `npm.ps1` is blocked by execution policy, use `npm.cmd run check`.
- `npm run check:quick`: runs all checks above without the Playwright end-to-end tests.
- `npm run format`: auto-formats frontend (`prettier --write`) and backend (`ruff format`).
- `npm test`: runs all backend unit/API tests (`uv run pytest`), frontend unit tests (`vitest run`), and Playwright end-to-end tests (`playwright test`), failing if any fail. On Windows PowerShell if `npm.ps1` is blocked by execution policy, use `npm.cmd test`.
- `npm run dev`: starts backend (`http://127.0.0.1:8000`) and frontend (`http://localhost:5173`).
- `npm start`: builds the frontend and starts FastAPI serving `frontend/dist` and `/api` together locally (matching Render).
- `npm run seed`: resets the database to sample data.

Keep `docs/spec.md`, the affected area files in `docs/specs/` (including repo layout, limits/caps, env vars, token values, and test counts), `docs/TECH_STACK.md`, `.env.example`, and subagent instructions (`.agents/agents/`, `.claude/agents/`) up to date in the same change whenever you add modules, env vars, or change UI shell/auth/spec structure, and update `docs/STATUS.md` when you finish a piece of work.
