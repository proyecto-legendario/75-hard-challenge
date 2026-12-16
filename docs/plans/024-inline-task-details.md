---
plan: 024-inline-task-details
status: in-progress
---

# 024 — Reading log inside the reading task

## Problem

On Today, the reading log sits between checklist rows as a separate
disclosure (`src/features/DayChecklist.tsx`). A task with `logMaterial`
rendered `MaterialList` as a sibling _below_ its `ChecklistItem` once the
counter moved, the task was done or materials existed. `MaterialList`
started **expanded** with a full form card per book, so every task below
it moved down, and the list read as its own section rather than part of
the reading task. The row also carried a page counter with `−`/`+`
steppers.

## Owner decisions (2026-12-15)

- **Reading only for now.** The exercise log keeps its current placement;
  attaching it to workout tasks is a later plan (open question: two
  workout tasks share one per-day exercise log).
- **No page counter on the checklist.** The reading task row is a plain
  check: no `x / 10 pages` detail, no steppers, no progress bar.
- **Checking opens the drawer.** Checking the reading task completes it
  (the existing `toggleTask` sets the counter to its target) and opens the
  reading log inside the task card. Skipping the log is fine: the task
  just stays checked. Unchecking closes the drawer.
- **No pages field in the drawer.** The drawer form drops the pages field
  and its "adds to the day's page counter" hint; pages saved earlier are
  kept on edit. `/reading/add` keeps its pages field.
- **20 entries per task per day.** The existing store limit
  (`READING_LIMITS.maxMaterialsPerTaskDay`) is now visible: the drawer
  and `/reading/add` say so at the limit instead of failing silently.
- **Submit disappears once saved.** A saved, unchanged entry shows only
  its trash button; editing it brings Submit back.

## Design

- `ChecklistItem` gets an optional details drawer: a chevron button at the
  trailing edge and a collapsible area rendered **inside the same card**,
  under the row. VoiceOver announces the chevron's expanded state.
- The drawer is available while the reading task is checked or has logged
  entries; the chevron opens or closes it. The row's detail line lists the
  logged titles.
- `MaterialList` loses its own collapsible header; it renders its entries
  and a "See all" link as drawer content.
- Logged pages still add to the task counter (plan 019) in storage; the
  engine is untouched. The same drawer shows on `/day/[dayKey]`.

## Commit checklist

- [x] `ChecklistItem`: optional `details`, `detailsExpanded`,
      `onToggleDetails`; chevron with expanded state; `IconButton` takes
      `expanded`.
- [x] `DayChecklist`: reading task as a plain check, no counter; checking
      opens the drawer, unchecking closes it; detail lists logged titles.
- [x] `MaterialList`: drop the collapsible header; "See all" at the bottom.
- [x] `MaterialList`: drop the pages field and `reading.pagesHint`.
- [x] Show the 20-entry limit (`reading.limitReached`) in the drawer and
      `/reading/add`.
- [x] Hide Submit on saved, unchanged entries; show it again on edit.
- [x] `npm run check` passes.
- [x] Verify on the simulator: check, skip logging, log a book, uncheck,
      past day.
- [x] Update living docs: `docs/user-flows.md` (Today, F12),
      `docs/screens.md` (Today).
