---
plan: 019-reading-pages-counter
status: in-progress
created: 2026-12-12
scope: reading-log pages feed the day's reading task counter (add on save, delta on edit, subtract on remove); digits-only page input hardened and tested.
---

# 019 — Reading-log pages feed the day counter

## Goal

When the user saves a reading-log entry with pages, those pages are added
to the day's reading task counter. The counter shown on Today reflects
the sum: creating an entry adds its pages, editing one adjusts the counter
by the difference, removing one subtracts its pages. When the counter
reaches the task target (ten pages in the built-ins), the task is done,
exactly as if the user had tapped `+`.

The page input accepts whole numbers only. Typing or pasting anything
other than digits is stripped; the store already rejects non-integer or
negative pages, and this plan makes the rule explicit, capped and tested.

This plan amends plan 011: its owner decision "Metadata only: materials
never change whether a task or a day passes. The engine
(`src/engine/evaluate.ts`) is not touched" is superseded for the counter
value. The engine itself still is not touched — materials now write the
task log through the existing `writeLog` path, the same way photos do,
and `isTaskDone` keeps deciding done from the log value.

## Owner decisions (confirmed by the owner, 2026-12-12)

- **Additive, not derived.** Material pages add on top of whatever the
  counter already holds; the manual `+`/`−` steppers keep working and the
  two sources simply sum. The alternative — the counter always equals the
  sum of logged pages, with manual stepping disabled for `logMaterial`
  counter tasks — was considered and declined.
- **Pages now affect the day.** Accepts the amendment to 011 above: ten
  logged pages complete the reading task and can pass the day. Entries
  with no page count (`pages: null`) change nothing.
- **Cap.** Pages per entry: whole number, 0–9999, four input digits max.
- **Field hint.** The pages field shows a one-line hint that pages add
  to the task counter (`reading.pagesHint`), in English and Spanish, so
  the behavior is not a surprise.

## Commit checklist

Items describe logical work units; commits require a separate user
request.

1. [x] Pure helpers in `src/features/readingLog.ts`:
       `parsePagesInput(raw: string): string` (strip every non-digit,
       cap at 4 chars) and
       `counterValueAfterMaterial(currentValue: number, oldPages: number | null, newPages: number | null): number`
       (add `newPages`, subtract `oldPages` on edit, no-op when both are
       null, clamp at 0). Tests in
       `src/features/__tests__/readingLog.test.ts`: create 0→N, edit
       delta positive and negative, remove subtracts, clamp at 0,
       null pages no-op, `parsePagesInput` strips letters, dots, signs,
       pasted text and caps length.
2. [x] Store (`src/state/appStore.ts`): `saveMaterial` create path adds
       `pages` to the task counter via the existing `writeLog(task,
  dayKey, value, text)` after `materials.create`; the edit path
       applies the delta through `counterValueAfterMaterial`; the
       existing log's `text` is preserved as `setTaskValue` does.
       `deleteMaterial` subtracts the entry's pages the same way.
       `src/engine/**` untouched; manual `stepCounter` unchanged.
       Gating unchanged (`canWriteDay` already guards both paths, so
       materials on locked days cannot move the counter).
3. [x] MaterialList (`src/features/MaterialList.tsx`): the pages input
       routes every change through `parsePagesInput`, keeps
       `keyboardType="number-pad"`, adds `maxLength={4}` and
       `inputMode="numeric"`; submit keeps `Number.parseInt` on the
       stripped draft. No engine or DayChecklist change: the counter
       reads the same log it already reads.
4. [x] Strings (D06): `reading.pagesHint` in `src/i18n/en.ts` and
       `es.ts`, shown under the pages field; no other new keys.
5. [x] `npm run check` green; manual simulator pass: submit a 6-page
       book → counter shows 6 → submit a 4-page book → counter 10 and
       task done → edit the second book to 2 pages → counter 8, task
       not done → remove it → counter 6 → manual `+` still steps the
       same counter → letters cannot be typed or pasted into pages →
       an entry without pages moves nothing.
6. [x] Docs refresh in the same commit as the work:
       `docs/use-cases.md` (UC-24 steps say pages feed the counter),
       `docs/user-flows.md` (F12 step says the counter moves on save),
       `docs/screens.md` (MaterialList pages field note),
       `docs/known-limitations.md` (replace 011's "never checked
       against the counter" note with the new rule and its additive
       caveat: manual and logged pages sum, so removing an entry never
       erases manual progress), `README.md` (feature bullet: logged
       pages feed the day counter), this plan supersedes the 011
       clause, and `AGENTS.md` "Active plan" points here while it runs.

## Risks

- Manual and logged pages share one number: `−` can take the counter
  below the logged sum, and later edits apply their delta to whatever
  value is there. Accepted under the additive rule and documented in
  known-limitations.
- Attempts started before plan 011 carry no `logMaterial` flag, so their
  counter stays manual-only. Already documented in 011; unchanged here.
- The widget shortcut (011 item 12) saves through the same store
  action, so it inherits the new behavior without extra work once
  it lands.

## Planned parallel split (after approval)

Worktree `../75hard-019-reading-pages-counter`, branch
`feat/019-reading-pages-counter`.

- **Unit A — builder**: items 1 and 2 (helpers, tests, store). Writes
  `src/features/readingLog.ts`, `src/features/__tests__/readingLog.test.ts`,
  `src/state/appStore.ts`.
- **Unit B — builder**: items 3 and 4, after A (uses
  `parsePagesInput`). Writes `src/features/MaterialList.tsx`,
  `src/i18n/en.ts`, `src/i18n/es.ts`.
- **Unit C — orchestrator**: items 5 and 6 (check gate, living docs).
- **Unit D — reviewer** after A–C: diff review against D06, D09, D10,
  D11, D14 and this checklist, then the `npm run check` gate.
