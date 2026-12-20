---
plan: 032-today-checklist-order
status: in-progress
---

# 032 — Activity order in Today and Progress

Put workouts and reading first in Today so their detail controls are easy
to find after completion. A workout can be checked off before its type and
duration are logged, and reading material can be logged after the page
target is reached.
Use the same relative order for the activity metrics shown in Progress.

## Behavior

- Use the same order within Pending and Done: workouts, reading, diet,
  any remaining activities, then water. In 75 Hard and 75 Medium, this
  places the progress photo between diet and water.
- Preserve definition order within each group, including the two workouts
  in 75 Hard. Completing or undoing an activity moves it to the other
  section at its ordered position, regardless of completion time.
- Keep the workout and reading detail controls available on their Done
  rows, including when all required activities are complete. Users can
  record the workout type and duration or the reading material from there.
- In the Progress insights card, show exercise icons first, Top Reading
  next, and Average Water last. The card currently has no diet metric.

## Implementation

- Order the task list in `src/app/(tabs)/today.tsx` before passing it to
  `DayChecklist`. The shared checklist already splits rows by completion
  while preserving input order, and the day detail screen also uses it.
- Recognize workouts via workout metadata and reading via the reading
  task ID or material logging flag. Use the built-in IDs for diet and
  water rather than matching translated titles or guessing from task type.
  Keep other custom tasks in their relative definition order.
- Apply the display order to existing and new attempts from their current
  definitions without changing saved definitions or completion rules.
- Set the metric order for the Progress tab through
  `src/components/AttemptInsightsSection.tsx`. Preserve its existing
  empty states and the order used by the archived attempt screen.

## Commit checklist

- [x] Apply the Today display order and test both sections with tasks
      completed out of order, reopened, and restored from an existing
      attempt. Cover 75 Soft, both 75 Hard workouts, the progress photo,
      and custom tasks.
- [ ] Verify on the iPhone simulator that a completed workout stays above
      diet in Done and can record workout type and duration. Complete
      reading after diet and water and verify it moves above them and its
      material form still opens, including after the day is complete.
- [x] Reorder the Progress insights.
- [ ] Verify the Progress card in the simulator with exercise, reading,
      and water data and with missing data, including the empty reading
      state shown in the screenshot.
- [x] Update `docs/screens.md` and `docs/user-flows.md` in the same commit
      as the behavior change and run `npm run check`.
