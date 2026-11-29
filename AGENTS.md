# 75 Hard Challenge — agent guide

Hardline: a fully local iPhone tracker for the 75 Hard challenge and custom
challenges like it. Stack: Expo (dev builds) + React Native + TypeScript
(D08). Product brief: [`prompt.md`](./prompt.md). All docs and writing in
this repo are in English (D03).

**Active plan:** none open for code. [`005`](./docs/plans/005-expo-ios-app.md)
(the v1 app) is done; it superseded [`003`](./docs/plans/003-mvp.md). Plan
[`004`](./docs/plans/004-doc-reinforcement.md) and plan
[`002`](./docs/plans/002-english-docs-and-product-baseline.md) await the
owner's cerebro review to close their last checklist item.

## Product invariants

- **Writing is English-only** (D03). The UI is bilingual, Spanish and
  English, through `src/i18n` — never hard-coded UI strings (D06).
- **Difficulty is data** (D09): `passRatio`, `allowedMisses`, `onMiss`
  (`restart` | `rollback` N days | `continue`) on the challenge definition.
  Hard (the default for 75 Hard) keeps the strict rule: any miss restarts at
  Day 1. Attempts are archived, never deleted.
- **No accounts, on-device only** (D10): no backend, no network except
  StoreKit, no analytics. UUID keys, timestamps and `deleted_at` everywhere.
- **Day boundary** is the user's custom day end, 21:00–06:00, default
  midnight (D11). Only the engine maps instants to day keys.
- **Trial then one-time purchase** (D12): gating goes only through
  `isUnlocked()`; expiry never deletes or hides data.
- **Built-in 75 Hard** tasks: strict diet, two 45-minute workouts (one
  outdoors), one gallon of water, ten pages of nonfiction, one progress
  photo — all required under Hard.

## Plan management

Plans in this repo are managed through **cerebro** (`~/Documents/Projects/cerebro`,
the org plan dashboard). Keep cerebro open (`npm run dev` inside it) to view,
discuss and update plans; its chat and comments run through the local opencode
service. Direct edits to `docs/plans/*.md` are fine, but review and status
tracking happen in cerebro.

## Commands

```bash
npm install
npm run check        # typecheck + lint + prettier check + jest (must pass before commits)
npm test             # jest only
npx expo run:ios     # dev build on simulator (needs Xcode + CocoaPods)
npm start            # dev server for an installed dev build
npm run prebuild     # regenerate ios/ (never edit or commit ios/)
```

Add native packages with `npx expo install <pkg>`. Expo ships breaking
changes every SDK: read the installed package typings or the versioned docs
(`https://docs.expo.dev/versions/v58.0.0/`) before using an API.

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

See README "Architecture" and plan 005 for the full record. Rules:

- `src/engine/` is pure (no React Native imports) and owns all day/streak/
  reset logic; change it only with tests in `src/engine/__tests__/`.
- Challenge definitions are versioned JSON validated by
  `src/challenges/schema.ts`; built-ins live in `src/challenges/templates/`.
- Data access goes through `src/data/repositories.ts` interfaces; schema
  changes are new entries in `src/data/migrations.ts`, never edits.
- Routes in `src/app/` use only `src/components/`, `useTheme()` tokens and
  `t()`; no raw colors or font sizes outside `src/theme/` (see THEMING.md).
- Product values (bundle id, app group, trial days, product id) live in
  `src/config/product.json`.
- The widget (`targets/widget/`) reads only the App Group summary written by
  `src/services/widget.ts`; keep `WidgetSummary` in sync on both sides.
