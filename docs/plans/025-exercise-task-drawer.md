---
plan: 025-exercise-task-drawer
status: in-progress
---

# 025 — Exercise log inside each workout task

## Problem

Plan 024 moved the reading log into the reading task's card. The exercise
log still sat between checklist rows: Today passed `ExerciseDay` into
`DayChecklist`, which rendered it after the first reading task (or at the
end). The "What exercise did you do?" disclosure pushed the remaining tasks
down and was not tied to the workout tasks it belongs to.

## Owner decisions (2026-12-17)

- **Every exercise task gets its own drawer** with the exercise form, the
  same pattern as the reading task (024).
- **No standalone section on Today**, with or without a workout task, in
  any Today state. Exercise without a workout task is logged from the
  Exercise tab, the widget or Shortcuts.
- This settles 024's open question with option 3: entries are **linked to a
  task**, so the two 75 Hard workouts each show their own entries.

## Design

- **Workout task** = a task with `health.kind === 'workout'`
  (`isWorkoutTask`). In 75 Hard: `workout-outdoor` and `workout-2`.
- **Data:** migration 6 adds a nullable `task_id` to `exercise_entries`.
  `ExerciseInput.taskId` is set on create only; edits keep it. Apple Health
  imports and entries from `/exercise/add` stay unlinked (null). The store
  rejects a `taskId` that is not a workout task of the active attempt. Day
  limits (50 activities, 18 hours) still count every entry of the day.
- **Checklist:** a workout task keeps its checkbox. Checking it opens the
  drawer (unchecking closes it); the chevron toggles it while the task is
  checked or has entries. The drawer lists the task's entries for the day
  (oldest first, tap to edit in `/exercise/add`) with their total, then an
  inline form: activity chips, minutes, **Add exercise**. "See all" opens
  `/exercise`. The row's detail line lists logged activities and minutes.
- **Placement:** the standalone `ExerciseDay` section is removed from
  Today (checklist and every non-active state) and the component deleted,
  with its `exercise.todayCount` string.
- **Detail line:** a shared `summarize` helper cuts long lists with an
  ellipsis (fixes the cut-off reading subtitle noted in 024).

## Commit checklist

- [x] Migration 6 (`task_id`), `ExerciseInput.taskId`, repository read and
      insert; repository test for the link surviving an edit.
- [x] `isWorkoutTask`, `taskExerciseEntries`, store validation of `taskId`;
      unit tests.
- [x] `ExerciseTaskLog` drawer content (entries, total, inline form, limits).
- [x] `DayChecklist`: workout drawers; `summarize` with ellipsis and tests.
- [x] Remove the standalone exercise section from Today entirely; delete
      `ExerciseDay`.
- [x] `npm run check` passes.
- [x] Verify on the simulator: check a workout, add an entry, edit it,
      second workout keeps its own list, validation, uncheck; record a GIF
      for the PR. The past-day screen was not checked: the attempt had just
      restarted, so it had no earlier day.
- [x] Update living docs: `docs/user-flows.md` (Today, F15),
      `docs/screens.md` (Today, `/exercise`), `docs/known-limitations.md`
      (Exercise log), `README.md`.
