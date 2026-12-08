# Pipeline

## Requirements

| ID | Requirement |
|----|-------------|
| R-PIPE-1 | One column per stage, in stage order, each holding its deals as cards. |
| R-PIPE-2 | A card shows the deal's name, organization, value, probability and close date. Late deals stand out. Clicking a card opens the deal's page. |
| R-PIPE-3 | Dragging a card to another column changes the deal's stage and probability, and writes a stage change. |
| R-PIPE-4 | A card can be dropped anywhere in a column, including higher or lower in its own column, and stays in that place after a refresh. Moving within a column writes no stage change. |
| R-PIPE-5 | The board header shows the total value and expected revenue of all open deals. Each column header shows its own count, total value and expected revenue. |
| R-PIPE-6 | Totals change as soon as a card is dropped, without waiting for the server. If the server refuses the move, the card goes back and an error message shows. |
| R-PIPE-7 | Each column has an "Add deal" button that opens the deal form with that stage already chosen. The new card appears at the top of the column. |
| R-PIPE-8 | A filter box above the board hides the cards whose name, organization and main contact don't match. The totals still count every deal. |
| R-PIPE-9 | Won and Lost are folded into narrow columns that show their count and value. A card dropped on one moves the deal to that stage. Clicking a folded column opens a panel listing its deals, from which a deal can be opened or dragged back onto an open column. |

## Card ordering and rules

- The backend owns the business rules, apart from the instant totals on the pipeline (R-PIPE-6), which the server's answer then confirms.
- `position` orders cards within a column. A drop between two cards takes the midpoint of their positions; a drop at the top or bottom takes the neighbour's position minus or plus 1. When a gap gets too small (under 1e-6), the column is renumbered 1, 2, 3… in the same transaction.

## API

| Method and path | What it does |
|-----------------|--------------|
| `POST /deals/{id}/move` | Body `{stage, before_id, after_id}`: changes stage if different (recording a stage change and updating `updated_by_*` from the verified token) and sets the position between the two neighbours. Returns the updated deal. |

## Design

- Page header with card filter box (`Filter cards`) and `Add deal` button.
- Full-width summary panel with Open value, Expected revenue, and stacked stage bar with percentage labels.
- Four equal-width open columns + two 76 px folded columns (`Won`, `Lost`) with vertical labels and drop hints.
- Cards stay compact without record author columns; they show name, Late badge when late, value, main contact initials + contact/organization text, probability bar, and close date.
- Clicking a folded column opens a non-modal `ClosedDealsPanel` inside `DndContext` so closed deals can be opened or dragged back onto an open column.
