# Plan: dark mode

## Files that change

### Theme & tokens
- `frontend/index.html` — inline pre-paint script to read the saved theme from `localStorage` and set `data-theme="dark"` on `<html>` before React mounts (defaulting to light).
- `frontend/src/theme/tokens.css` — semantic ink/surface/control tokens (`--ink`, `--card`, `--input-bg`, `--hover`, `--skeleton-a`, `--skeleton-b`, `--chart-grid`, `--chart-cursor`, etc.) plus a `[data-theme="dark"]` block defining dark-mode values (`--page: #04232E`, `--panel: #000000`, `--ink: #CDD8DB`, calibrated `--muted`, `-text` variants, badge tints, and shadows).
- `frontend/src/theme/global.css` — replace remaining hardcoded light-mode hex/`rgba(...)` colors with CSS custom properties from `tokens.css`, keep the Dashboard Hero left card on `--midnight` with `--sea-mist` ink in both modes while the right card uses `--panel`, and style the top-bar theme toggle button.
- `frontend/src/theme/theme.tsx` *(new)* — `ThemeProvider` and `useTheme` hook managing `'light' | 'dark'` state, defaulting to `'light'`, syncing `document.documentElement.dataset.theme`, and persisting to `localStorage`.

### App shell & components
- `frontend/src/App.tsx` — wrap the app in `ThemeProvider`.
- `frontend/src/components/TopBar.tsx` — add the Moon/Sun icon button (`lucide-react`) on the far right of `.topbar-in` with an accessible label (`Switch to dark mode` / `Switch to light mode`).
- `frontend/src/components/charts/RevenueChart.tsx` — replace hardcoded `rgba(7, 59, 76, ...)` and `#fff` SVG props with CSS custom properties (`var(--chart-grid)`, `var(--muted)`, `var(--chart-cursor)`, `var(--panel)`).
- `frontend/src/components/charts/DealsWonChart.tsx` — replace hardcoded `rgba(7, 59, 76, ...)` SVG props with CSS custom properties (`var(--chart-grid)`, `var(--muted)`, `var(--chart-hover)`).

### Tests & verification artifacts
- `frontend/src/components/TopBar.test.tsx` — unit tests for default light mode, toggling to dark mode and back, `data-theme` attribute updates, accessible label changes, and `localStorage` persistence.
- `frontend/src/theme/theme.test.tsx` *(new)* — unit tests for `ThemeProvider` / `useTheme` (default light, ignoring invalid stored values, toggling, persistence).
- `e2e/dark-mode.spec.ts` *(new)* — Playwright E2E spec verifying the toggle works across sections, dialogs/charts/toasts follow the active mode, and the choice persists after `page.reload()`.
- `docs/changes/dark-mode/*.png` — screenshots of the Dashboard and Pipeline in both light and dark modes.
- `docs/STATUS.md` — update status once implementation and checks are complete.

---

## Order of work

### Phase 1: Design tokens & pre-paint setup
1. Add semantic tokens to `frontend/src/theme/tokens.css` for any colors currently hardcoded in `global.css` and the Recharts components, keeping light mode values identical to today.
2. Add the `[data-theme="dark"]` block in `frontend/src/theme/tokens.css` with `#04232E` (`--page`), `#000000` (`--panel`), `#CDD8DB` (`--ink`), an elevated dark card/control surface for nested elements, and WCAG AA (≥ 4.5:1) `-text`, `--muted`, `--negotiation`, and badge tint tokens.
3. Add the tiny pre-paint script in `frontend/index.html` to apply `data-theme="dark"` immediately when saved in `localStorage`.

### Phase 2: Replace hardcoded colors & wire theme state
1. Create `frontend/src/theme/theme.tsx` (`ThemeProvider`, `useTheme`) and wrap the application in `frontend/src/App.tsx`.
2. Update `frontend/src/theme/global.css` to consume tokens everywhere (panels, nested cards, tables, hover states, skeleton shimmer, forms, Radix dialogs/popovers/menus, toasts, and pipeline columns/cards), keeping the Dashboard Hero left card Midnight in both modes and styling the TopBar toggle button.
3. Update `frontend/src/components/charts/RevenueChart.tsx` and `frontend/src/components/charts/DealsWonChart.tsx` to use CSS custom properties for gridlines, axis ticks, cursors, and dot strokes.
4. Add the Moon/Sun icon button toggle to `frontend/src/components/TopBar.tsx` on the far right of the top bar.

### Phase 3: Tests, visual verification & screenshots
1. Add/update unit tests in `frontend/src/theme/theme.test.tsx` and `frontend/src/components/TopBar.test.tsx`.
2. Add `e2e/dark-mode.spec.ts` to test toggling on every section, persistence across reload, and dialogs/charts/toasts in dark mode.
3. Run `npm run check` (`prettier`, `eslint`, `ruff`, `tsc -b`, `ty`, `gitleaks`, `pytest`, `vitest`, `playwright`).
4. Capture and save screenshots of the Dashboard and Pipeline in both light and dark modes under `docs/changes/dark-mode/`, inspect them by eye with zero console errors, and update `docs/STATUS.md`.

---

## Risks

- **Nested card separation on `#000000` panels**: Dark shadows (`--shadow`) are invisible against `#000000` panels, so nested cards (pipeline deal cards, follow-up rows, closed-deals panel items) could blend into their parent panel unless given an elevated dark surface token (e.g., `#0A2E3A` or subtle light-alpha tint) without introducing single-edge borders.
- **WCAG AA contrast on dark surfaces**: `--cerulean-text`, `--raspberry-text`, `--negotiation`, `--muted`, and badge tints need exact contrast verification (≥ 4.5:1 for body text, ≥ 3:1 for large text/UI parts) on `#000000`, `#04232E`, and `#073B4C` (Dashboard Hero left card).
- **Portaled UI (Radix dialogs, dropdowns, popovers, toasts)**: Portals render at `document.body` outside `#root`; placing `data-theme="dark"` on `<html>` (`document.documentElement`) ensures all portaled overlays inherit dark tokens automatically.
- **Recharts SVG styling**: SVG attributes like `stroke` and `fill` in Recharts only react to theme switches if they reference CSS custom properties (verified in real Chrome) rather than static JS constants.
- **Light-mode regression**: Refactoring hardcoded hex values in `global.css` into tokens could accidentally shift a light-mode shade; light-mode token values must match the existing CSS byte-for-byte.

---

## Proof

### Unit tests (`npm run test:web` / Vitest)
- `frontend/src/theme/theme.test.tsx`:
  - Defaults to `'light'` when `localStorage` is empty or holds an unexpected value.
  - `toggleTheme` switches `'light'` ↔ `'dark'`, updates `document.documentElement.dataset.theme`, and writes to `localStorage`.
  - Restores `'dark'` on mount when `localStorage` has `'dark'`.
- `frontend/src/components/TopBar.test.tsx`:
  - Renders the theme toggle button with an accessible label (`Switch to dark mode` in light mode).
  - Clicking the toggle switches to dark mode, updates the label (`Switch to light mode`), and persists the choice across remounts.
- Existing frontend suite (`17` files, `103` tests, ≥ 80% coverage) continues to pass with no regressions.

### End-to-end tests (`npm run test:e2e` / Playwright in real Chrome)
- `e2e/dark-mode.spec.ts`:
  - Opens the app on Dashboard and confirms light mode is active by default (`data-theme` is not `'dark'`, computed background matches `#F0F4F5`).
  - Clicks the top-bar theme toggle and verifies dark mode applies (`data-theme="dark"`, computed page background `#04232E`, panel background `#000000`, Hero left card stays Midnight `#073B4C`).
  - Navigates across Pipeline, Deals, Contacts, and Organizations, confirming the toggle is present on every page and dark mode remains active.
  - Opens a dialog (e.g., Add deal) and triggers a toast/chart view to confirm overlays and charts render with dark-mode styles and zero console errors.
  - Reloads the page (`page.reload()`) and verifies dark mode is remembered.
  - Toggles back to light mode, reloads, and verifies light mode is restored.
- Existing E2E suite (`e2e/*.spec.ts`) continues to pass, and `npm run check` exits 0.
- Visual proof: `docs/changes/dark-mode/` contains screenshots of Dashboard and Pipeline in both light and dark modes.
