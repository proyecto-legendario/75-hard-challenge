---
plan: 024-inline-task-details
status: proposed
---

# 024 — Task details inside the checklist row

## Problem

On Today, the reading log and the exercise log sit between checklist rows
as separate disclosures. They push the remaining tasks down and are not
visually tied to the task they belong to.

What the code does today (`src/features/DayChecklist.tsx`):

- **Reading.** A task with `logMaterial` renders `MaterialList` as a
  sibling _below_ its `ChecklistItem` once the counter is above 0, the task
  is done or materials exist. `MaterialList` starts **expanded**
  (`useState(true)`) and shows a full form card per book (name, link,
  pages, genre, summary). Every task below it moves down by the card's
  height.
- **Exercise.** `ExerciseDay` is passed in from Today as `exerciseSection`
  and rendered **after the first reading task's row**, between that row and
  its reading list, or at the end of the list if no reading list shows.
  It is not attached to the workout tasks at all: the exercise log sits
  under "Read 10 pages", not under "Workout".
- Both disclosures are styled as loose labels outside any card, so they
  read as separate sections rather than as parts of a task.

## Proposal

Give `ChecklistItem` an optional **details drawer**: a chevron button at
the trailing edge of the row and a collapsible area rendered **inside the
same card**, under the title row. The task card grows when it is opened;
nothing is wedged between cards.

- **Collapsed by default.** The row's detail line carries a short
  summary, e.g. "2 books · 34 pages" or "2 activities · 95 min", so
  nothing needs opening just to check status.
- **Reading task:** the drawer holds `MaterialList`'s content (header and
  "see all" link folded into the drawer, form cards unchanged). It is
  available whenever the task has `logMaterial`, not only after the
  counter moves.
- **Workout tasks** (`task.health.kind === 'workout'`): the drawer holds
  the day's exercise rows, total, and "Add exercise".
- **No workout task in the challenge:** the standalone exercise section
  moves to the end of the checklist (after all tasks), never between them.
- Tapping the row body keeps its current action (toggle, counter, photo,
  note); only the chevron opens the drawer. Opening is per task and per
  day, kept for the session, with a VoiceOver `expanded` state.
- The past-day screen (`/day/[dayKey]`) gets the same drawers, so backfill
  shows the same layout.

## Open question — two workouts, one exercise log

Exercise entries belong to a **day**, not a task (no `taskId` on
`ExerciseRecord`). 75 Hard has two workout tasks. Options:

1. **Drawer on the first workout task only** (recommended for this plan).
   No data change; the second workout's row has no drawer.
2. **Same drawer on every workout task.** No data change, but the same
   entries appear twice.
3. **Link entries to a task.** New migration adding `task_id` to exercise
   entries, a task picker in the exercise form, and a rule for Apple Health
   imports. Most accurate, much larger; a separate plan.

## Commit checklist

- [ ] `ChecklistItem`: optional `details` slot, chevron button, collapsed
      area inside the card, `expanded` accessibility state.
- [ ] Reading: move `MaterialList` into the drawer of its task, collapsed
      by default, with a summary in the detail line.
- [ ] Exercise: move `ExerciseDay` into the workout task's drawer (per the
      chosen option); fall back to the end of the list without a workout
      task. Remove the `firstReadingIndex` placement.
- [ ] Same drawers on `/day/[dayKey]`.
- [ ] New EN/ES strings for summaries and the chevron's label.
- [ ] `npm run check` passes; verify on the simulator: 75 Hard, a custom
      challenge without a workout task, VoiceOver.
- [ ] Update living docs: `docs/screens.md` (Today, `/exercise`),
      `docs/user-flows.md` (F15, reading log flow), `README.md` if it
      describes the layout.
