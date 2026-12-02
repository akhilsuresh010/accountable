# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: **read this first** — the authoritative specification of the whole product as it stands today.
- `docs/TECH_STACK.md`: the technology stack and test layers.
- `docs/STATUS.md`: what's done so far and how to run the app.
- `docs/Review.md`: review policy used before merging.
- `docs/changes/<branch name>/`: each change has its own folder holding its `intent.md` and `plan.md`. **Only read the current branch's change folder** (do not read other change folders).

## Commands

- `npm test`: runs all backend unit/API tests (`uv run pytest`), frontend unit tests (`vitest run`), and Playwright end-to-end tests (`playwright test`), failing if any fail. On Windows PowerShell if `npm.ps1` is blocked by execution policy, use `npm.cmd test`.
- `npm run dev`: starts backend (`http://127.0.0.1:8000`) and frontend (`http://localhost:5173`).
- `npm run seed`: resets the database to sample data.

Update `docs/STATUS.md` when you finish a piece of work
