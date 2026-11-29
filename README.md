# 75 Hard Challenge

Progress tracker for the [75 Hard](https://75hard.com) challenge: five daily
tasks — strict diet, two 45-minute workouts (one outdoors), one gallon of
water, ten pages of nonfiction, a progress photo — for 75 straight days.
Miss one task on a day and the attempt restarts at day 1 (strict rule, D04).
Past attempts stay in history.

## The challenge

The tracker enforces the standard program. Each day has five tasks; all five
must be checked for the day to pass:

1. **Diet** — follow a strict diet of your choosing; no cheat meals, no
   alcohol. Declared once per attempt, checked daily.
2. **Two 45-minute workouts** — at least one outdoors, marked as such.
3. **One gallon (3.7 L) of water** — tracked as done or not done in v1.
4. **Ten pages of nonfiction** — tracked as done or not done in v1.
5. **Progress photo** — one per day; the day does not pass without it.

The rule is strict (D04): any unchecked task at the end of a day fails the
day, the attempt restarts at day 1, and the failed attempt is archived —
never deleted. There are no pauses, no resume, no partial credit. A day
closes at local midnight on your device (D07). Canonical detail lives in
[`docs/use-cases.md`](./docs/use-cases.md) and
[`docs/user-flows.md`](./docs/user-flows.md).

Stack TBD: the tech stack will be recorded in `docs/plans/003-mvp.md` and
`docs/decisions.md` when the owner decides.

All docs and writing in this repo are in English (D03).

## How agents work in this repo

- `opencode` starts with the **orchestrator** as the default primary agent. It
  reads the docs, drafts a numbered plan in `docs/plans/`, and stops for your
  explicit approval before any implementation work.
- After approval it delegates to subagents with narrow write scopes
  (`locator` read-only search, `builder` edits `src/**` + plan checkboxes,
  `reviewer` read-only diff review) and keeps the plan checklist in sync.
- Every agent denies reads of `*.env` files. The orchestrator asks before
  `git push`, `git reset --hard` and `git clean`.
- Full setup and portability notes: [`.opencode/README.md`](./.opencode/README.md).
- Repo rules for agents: [`AGENTS.md`](./AGENTS.md).

## Documentation layout

| Path | Kind |
| --- | --- |
| `docs/plans/` | numbered, frozen plans with commit checklists |
| `docs/decisions.md` | append-only decision log |
| `docs/use-cases.md` | living doc |
| `docs/user-flows.md` | living doc |
| `docs/known-limitations.md` | living doc |
