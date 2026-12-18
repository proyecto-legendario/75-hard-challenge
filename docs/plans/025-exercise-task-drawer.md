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
- **Later the same day:** no entry stays unlinked by design. Apple Health
  imports are linked to the task they completed, and the standalone form
  gets a Task field whose default follows the activity type.

## Design

- **Workout task** = a task with `health.kind === 'workout'`
  (`isWorkoutTask`). In 75 Hard: `workout-outdoor` and `workout-2`.
- **Data:** migration 6 adds a nullable `task_id` to `exercise_entries`.
  `ExerciseInput.taskId` is set on create only; edits keep it. Apple Health
  imports and entries from `/exercise/add` stay unlinked (null) (see the
  follow-up below). The store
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

### Follow-up: link every entry to a task (owner request, 2026-12-17)

Health imports and `/exercise/add` entries were unlinked, so a task checked
off by Health showed an empty drawer, inviting a duplicate manual entry.

- **Health:** `assignWorkouts` returns the task → workout pairing that
  `matchWorkouts` used to drop. Each sync calls `healthTaskLinks` for the
  attempt's days in range and stores it through
  `ExerciseRepository.linkHealthTasks`; workouts that complete nothing are
  unlinked. Health entries are never edited by hand, so the match alone
  decides, and a manual check or uncheck does not change it. No migration.
- **Standalone form:** a **Task** dropdown (each workout task plus No task)
  shows when the day belongs to the current attempt and the challenge has
  workout tasks. `defaultExerciseTask` picks the first workout task with
  nothing logged that day whose outdoor rule fits the activity (walking,
  running, hiking, cycling → outdoor), else any empty workout task, else
  none. Editing can move or clear the link (`taskId` undefined on update
  keeps it). The store also rejects a task on a day before the attempt.

- [x] `assignWorkouts`, `healthTaskLinks`, `linkHealthTasks`, sync wiring;
      tests.
- [x] `defaultExerciseTask`, task edits in the repository, Task field in
      `/exercise/add`; tests.
- [x] `npm run check` passes.
- [x] Verify the Task field on the simulator: Strength defaults to the
      second workout, then falls back to the outdoor one once the second has
      an entry; the saved entry shows in that task's drawer; editing keeps
      the task. Health linking is covered by unit tests only: the simulator
      has no Health workouts.
- [x] Update living docs: `docs/user-flows.md` (F15), `docs/screens.md`
      (Today, `/exercise/add`), `docs/known-limitations.md`, `README.md`.
