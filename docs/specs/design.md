# Design and Shared UI

Visual design follows the brand guidelines (`.agents/skills/brand/SKILL.md` / `.claude/skills/brand/SKILL.md`), guided by mockup B ([`docs/mockups/b-dashboard.html`](../mockups/b-dashboard.html) and [`docs/mockups/b-pipeline.html`](../mockups/b-pipeline.html)); where the spec and a mockup differ, the spec wins.

## Requirements

### Validation

| ID | Requirement |
|----|-------------|
| R-DATA-9 | Forms reject a missing required field, a malformed email or website, a negative value and a probability outside 0–100. The error shows next to the field. The backend checks the same rules and returns a 422 with the field name. |

### Deleting (confirmation dialogs)

| ID | Requirement |
|----|-------------|
| R-DEL-1 | Every delete opens a confirmation dialog first. Cancel leaves everything as it was. |
| R-DEL-2 | The dialog says what will happen to linked records, with counts. For example: "Delete Northwind Traders? Its 4 contacts and 3 deals will be kept, with no organization." |

### Shared tables (Organizations, Contacts, Deals)

| ID | Requirement |
|----|-------------|
| R-TBL-1 | Each table has a search box that filters rows as you type, matching any visible text column (including formatted values, dates and "Late"), ignoring case. |
| R-TBL-2 | Clicking a column heading sorts by that column; clicking again reverses the order. An arrow shows the current sort. |
| R-TBL-3 | An "Add" button opens a form for a new record. The new record appears in the table straight away. |
| R-TBL-4 | Each row has Edit and Delete actions. Clicking anywhere else on the row opens the record's page. |
| R-TBL-5 | Searching, sorting and filtering happen in the browser on the full list, with no paging, and stay fast with up to 500 rows. |
| R-TBL-6 | When the table is empty, or the search finds nothing, it says so and offers the Add button. |

### Global search

| ID | Requirement |
|----|-------------|
| R-SEARCH-1 | A search box in the top bar searches organizations, contacts, and deals by name, ignoring case, and returns identical results on SQLite and Postgres. |
| R-SEARCH-2 | Typing in the search box opens a live dropdown grouped under Organizations, Contacts, and Deals (up to 8 matches per group, or a plain `"No matches"` message when nothing matches). |
| R-SEARCH-3 | Clicking a search result (or choosing one with keyboard arrow keys and `Enter`) opens that record's page and closes the dropdown. Pressing `Escape` closes the dropdown. |

### Shared record page actions

| ID | Requirement |
|----|-------------|
| R-REC-6 | Each record page has Edit and Delete for the record itself. Deleting navigates back to the section list without refetching the deleted record. |

### Quality

| ID | Requirement |
|----|-------------|
| R-Q-1 | Works in current Chrome and Edge, on screens 1280 px wide and wider. |
| R-Q-2 | Forms, tables, dialogs and menus work from the keyboard, with a visible focus ring. Dialogs trap focus and close with Escape. |
| R-Q-3 | Text meets WCAG AA contrast (4.5:1 for body text, 3:1 for large text and UI parts). |
| R-Q-4 | No errors in the browser console during normal use. |
| R-Q-5 | Every screen shows a loading state while it waits for data, a plain error message with a "Try again" button if the backend can't be reached (or a "Back to ..." link when a record returns 404/422), and returns to the sign-in screen on 401. |
| R-Q-6 | Before a release is called done, someone walks through every section and action in a real browser, checking each screen by eye with no console errors. |
| R-Q-7 | The user menu in the top bar lets you switch theme between `Light`, `Dark`, and `System` across every page (including sign-in, charts, dialogs, and messages) and remembers the choice across reloads. `Light` is the default when no choice is saved; `System` follows the device's `prefers-color-scheme` setting and updates when it changes. |

## Brand tokens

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

## Writing in the UI

- Plain business English, short labels, no jargon, no exclamation marks.
- Money always shows its currency: `$48,500` in tables and cards, `$1.2M` on chart axes and funnel labels, and `USD` beside form fields.
- Buttons say what they do: "Add contact", "Save deal", "Delete organization", "Mark done".
- Dates show as `12 Mar 2026` in tables, and as "Today", "Yesterday" or "3 days overdue" where clearer.
- Confirmation dialogs name the record and say what happens to linked records (R-DEL-2).
- Empty states say what's missing and offer the next step: "No deals yet. Add the first one."

## App shell

- When signed out, routes render the Sign-in screen without the top bar (see [auth.md](auth.md)).
- When signed in, a sticky `--panel` top bar, 64 px high, soft shadow and no outline: Accountable wordmark (Sea Green circle with Midnight dot) on the left, followed by text tabs: Dashboard, Pipeline, Deals, Contacts, Organizations. Current tab has primary ink (`--midnight` in light mode, `--sea-mist` in dark mode) semibold text and a 3 px rounded Sea Green underline bar.
- To the right of the tabs sits the global search box (`Search...`, `--input-bg`, `--r-ctrl` 8 px radius) with a live `--panel` dropdown grouped into Organizations, Contacts, and Deals.
- On the far right of the top bar is the user initials button (`36 px` circular button with keyboard focus ring) that opens a Radix dropdown menu containing the user's display name and email, the three-way theme selector (`Light`, `Dark`, `System`), and `Sign out`.
- Content centred at max width 1376 px with 32 px side padding.

## List pages (Organizations, Contacts, Deals)

- Page header with title, record count, and primary "Add ..." button.
- Toolbar with search box (matching visible text, formatted money, dates, and "Late") and, on Contacts, the status segmented filter.
- 48 px rows, sticky sortable headings, right-aligned monospace numbers/dates, status/stage badges, row Edit/Delete icon buttons, keyboard row activation (`Enter`). Tables remain compact without author columns.
- Add/Edit forms in a 560 px Radix dialog with searchable `Combobox` selects for organization and main contact.

## Record pages

- Header panel with name, label–value key facts (including `"Added by"` and `"Last changed by"`), Edit and Delete buttons.
- Two-column layout below (see [organizations.md](organizations.md), [contacts.md](contacts.md), [deals.md](deals.md), and [activities.md](activities.md) for each record type's sections and timelines).

## Dialogs, messages and states

- Confirmation dialogs: `"Delete {name}?"`, linked-record impact sentence, `"Cancel"` and `"Delete {kind}"`.
- Bottom-right toast notifications for 4 seconds on save, delete, or move rollback.
- Loading: shimmer skeleton shapes matching content layout.
- Errors: network/server errors show `"Couldn't load {what}. Check the app is running, then try again."` with `"Try again"`; 404/422 errors on record pages show the server error message (e.g., `"That record no longer exists."`) with a `"Back to ..."` link.
