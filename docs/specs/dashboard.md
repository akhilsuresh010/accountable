# Dashboard

## Requirements

| ID | Requirement |
|----|-------------|
| R-DASH-1 | Four headline figures: open pipeline value, expected revenue (sum of value × probability over open deals), revenue won this month, and overdue follow-ups (count). |
| R-DASH-2 | A line chart of revenue won per month, and a bar chart of deals won per month, over the last 12 calendar months including this one. A deal counts in the month of its close date. |
| R-DASH-3 | A pipeline visual: value and count of open deals in each open stage. |
| R-DASH-4 | A sales funnel: for each stage from New to Won, the total value of deals that reached that stage or a later one. A deal's furthest stage is the latest stage it has been in, taken from its current stage and its stage changes. Lost deals count up to the furthest open stage they reached. |
| R-DASH-5 | Recent activity: the 10 latest activities and stage changes across all records, each showing who added/moved it and linked to its record. |
| R-DASH-6 | Follow-ups, in two views: "Due now" (overdue tasks, oldest first, then those due today) and "Coming up" (the next 14 days), each with a count. Each task can be marked done and links to its record. |
| R-DASH-7 | Every figure is worked out from the current data each time the dashboard loads. |

## API

| Method and path | What it does |
|-----------------|--------------|
| `GET /dashboard` | All dashboard figures (R-DASH-1 to R-DASH-6) in one response |

## Design

1. **Hero panel** (Midnight left 400 px + `--panel` right; in dark mode, the left card stays Midnight and the right card uses the dark `--panel` surface):
   - Left: today's date in Sea Mist, dynamic Instrument Serif summary sentence with italic Sea Green emphasis (e.g. `"Two deals won today. *Three follow-ups* need you."` or `"Nothing due today."`), and 2 × 2 headline figures (Open pipeline, Expected revenue, Won this month, Overdue follow-ups in `--raspberry-on-dark` when > 0).
   - Right: "Revenue won" 12-month total and Recharts area chart with fade fill, hover crosshair tooltip, and keyboard-focusable month triggers.
2. **Three panels in a row**:
   - *Deals won*: 12-month Marigold bar chart with hover and keyboard-focus tooltips.
   - *Open pipeline*: 40 px stacked horizontal bar by open stage, stage legend (count, value, expected revenue), and "View board" link to `/pipeline`.
   - *Sales funnel*: New to Won vertical bars in stage colours with short-form value and stage-to-stage conversion percentages.
3. **Two panels in a row (3:2)**:
   - *Follow-ups*: segmented switch ("Due now · N", "Coming up · N"), checkbox button to mark done, description, type icon + record link, and due pill.
   - *Recent activity*: vertical feed of the 10 latest activities and stage changes with type icons, stage badges, record link, author name, and timestamp.
