# Testing and Quality Checks

`npm test` runs all three test layers sequentially (with ≥80% unit test coverage enforced) and fails if any fail. `npm run check` runs formatting, linting (including max cyclomatic complexity 15), type checking (`tsc -b`, `ty`), secret scanning (`gitleaks`, configured in `.gitleaks.toml` to allow git-ignored `.env`), and `npm test` (`npm run check:quick` skips end-to-end tests; `npm run format` fixes formatting).

| Layer | Tool | Coverage |
|-------|------|----------|
| Backend unit and API | `uv run pytest` + `pytest-cov` (temporary DB, fixed `ACCOUNTABLE_TODAY`, ≥80% coverage) | Validation, probabilities, close dates, stage changes, delete rules & cascades, card positions & renumbering, timelines, dashboard math, seed coverage, 500-row performance, DB isolation (98 tests) |
| Frontend unit | `vitest run --coverage` (`Testing Library`, `@vitest/coverage-v8`, ≥80% coverage) | Formatting, badges, query loading/404/error states, data table search/sort/actions, delete confirmation wording, forms validation, contact filter, timeline, pipeline totals & rollback, dashboard charts/panels/summary, API client/hooks, pages (107 tests) |
| End to end | `playwright test` (installed Chrome, isolated ports 8100/5180 & temp DB) | First load, CRUD & persistence across refresh and fresh backend startup, linked record pages, activities & follow-ups, pipeline drag between/within columns, Won/Lost panels, move rollback, dashboard figures & chart tooltips, keyboard navigation & Escape, offline bundled fonts, error recovery, dark mode toggle & persistence |
