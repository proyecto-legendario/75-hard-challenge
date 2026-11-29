# 75 Hard Challenge — agent guide

Progress tracker for the 75 Hard challenge. Stack TBD: until the first
implementation plan records it in `docs/decisions.md`, treat all stack rules
as placeholders. All docs and writing in this repo are in English (D03).

**Active plan:** [`docs/plans/004-doc-reinforcement.md`](./docs/plans/004-doc-reinforcement.md) — in progress. Plan [`003`](./docs/plans/003-mvp.md) is approved but blocked: every checklist item waits on the stack decision (D02). Plan [`002`](./docs/plans/002-english-docs-and-product-baseline.md) awaits the owner's cerebro review to close its last checklist item.

## Product invariants (stack-agnostic)

These bind now, before any stack exists; stack commands and architecture stay
`TBD` until the stack decision lands.

- **Writing is English-only** (D03). The UI is bilingual, Spanish and
  English, through a locale dictionary — never hard-coded UI strings (D06).
- **Fail rule is strict** (D04): any unchecked daily task at end of day
  fails the day; a failed day restarts the attempt at day 1. Attempts are
  archived, never deleted. No pauses, no resume, no partial credit.
- **Accounts are individual** (D05): owner-own rows only; no sharing, no
  groups.
- **Day boundary** is local device midnight (D07).
- **The five daily tasks**: strict diet (no cheat meals, no alcohol), two
  45-minute workouts (at least one outdoors), one gallon (3.7 L) of water,
  ten pages of nonfiction, one progress photo. A day does not pass without
  the photo.

## Plan management

Plans in this repo are managed through **cerebro** (`~/Documents/Projects/cerebro`,
the org plan dashboard). Keep cerebro open (`npm run dev` inside it) to view,
discuss and update plans; its chat and comments run through the local opencode
service. Direct edits to `docs/plans/*.md` are fine, but review and status
tracking happen in cerebro.

## Commands

TBD (stack). Record the dev/build/lint commands here when the stack lands.

## Commit conventions

- **Conventional Commits**: `feat:`, `fix:`, `chore:`, `docs:` (scopes optional, e.g. `feat(ui):`)
- **Atomic commits**: one logical change per commit; the app must work at every commit
- **Branches**: `main` is the integration branch. All new work happens on feature branches (`feat/...`, `fix/...`, `chore/...`) and merges back to `main` with `--no-ff`
- **Push everything**: push feature branches to `origin` when work lands (not just `main`) so all work is visible on GitHub; keep branches after merge for history
- **Plan checkboxes**: tick `docs/plans/NNN-*.md` items in the same commit as the work they describe
- **Rollback**: prefer `git revert <sha>`; never rewrite pushed history
- Milestones get tags (e.g. `v0.1-mvp`)

## Plan versioning (docs/plans/)

- Each iteration gets a numbered file: `docs/plans/NNN-slug.md` (`001-mvp.md`, `002-....md`)
- Header carries `status: proposed | in-progress | done | superseded-by-NNN`
- Plans contain a **commit checklist** — check items off as they land; a new session resumes from the first unchecked item
- Plans are **frozen** once execution starts (only checkboxes/status change)
- **Living docs** (always current, edit freely): `docs/decisions.md`, `docs/use-cases.md`, `docs/user-flows.md`, `docs/known-limitations.md`, `README.md`, this file
- When a plan completes: mark `done`, fold outcomes into living docs, point "Active plan" above at the next file

## Agent setup

See [`.opencode/README.md`](./.opencode/README.md). One orchestrator (default
primary) plans and delegates; `locator`, `builder` and `reviewer` subagents
have narrow, deny-by-default write scopes. The orchestrator writes a numbered
plan under `docs/plans/` and stops for explicit approval before any
implementation work.

## Architecture

TBD (stack). Record the architecture here when the first implementation plan lands.
