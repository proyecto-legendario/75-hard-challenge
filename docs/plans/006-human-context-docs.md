---
plan: 006-human-context-docs
status: in-progress
created: 2026-12-01
scope: Documentation only — no src/, e2e/ or native changes. Verify and complete the human-facing context docs (flows, screens, limitations), and add enforced rules so every future plan keeps them current and runs in its own worktree with planned parallel delegation.
---

# Plan 006 — human context docs

## Goal

The repo has strong agent-facing docs (AGENTS.md, README architecture) and
living product docs (`docs/use-cases.md`, `docs/user-flows.md`,
`docs/known-limitations.md`), but no complete, screen-by-screen account of
what the app presents, and no rule forcing plans to keep these docs honest.
After plan 005 shipped 26 routes, a human (or a fresh agent session) cannot
get full product context without reading source.

This plan does two things:

1. **Complete the context pack for humans** — a new screen catalog
   (`docs/screens.md`), plus verification passes over the existing living
   docs so every claim matches the shipped code (plan 005 is the design
   record, but code is the truth being documented).
2. **Enforce freshness going forward** — AGENTS.md and the agent prompts
   gain a rule: every plan's commit checklist must include updating the
   living docs affected by that plan, in the same commit as the work.
3. **Parallel work in worktrees** — the agent workflow gains a second
   rule: each approved plan runs in its own git worktree
   (`git worktree add ../75hard-NNN-slug -b feat/NNN-slug`), so multiple
   plans/features proceed in parallel without stepping on each other's
   working tree. One worktree per plan; merge back to `main` with
   `--no-ff` as today; remove the worktree after merge. The main checkout
   stays the integration view.
4. **Parallel delegation, planned up front** — the orchestrator prompt
   adopts kuent's "Parallel delegation" section (map independent vs
   dependent units; launch every independent unit in one tool block; list
   subagents and dependencies; a dependent unit waits for its dependency),
   plus one addition: the approval reply names the planned parallel
   agents — how many, which units, which depend on which — so the owner
   sees the parallelization before approving, not after.

Audience: a new contributor (human or agent) should be able to read
README + `docs/use-cases.md` + `docs/user-flows.md` + `docs/screens.md` +
`docs/known-limitations.md` and understand the whole product without
opening `src/`.

Scope guard: documentation and `.opencode/` prompt files only. No app code,
no migrations, no plan 002/004 closure (that still waits on cerebro).

## Owner decisions

None blocking. Defaults chosen (say the word to change any):

- **New file `docs/screens.md`** rather than folding screens into
  `docs/user-flows.md`. Flows describe behavior across screens; the catalog
  describes what each route presents. Separate files keep both readable.
- **Depth per screen**: one section per route with purpose, what it shows
  (key elements and states), trial gates (only via `isUnlocked()`, D12),
  and where it navigates. Not an element-by-element component spec.
- **Verification, not memory**: every documented claim is checked against
  the route file in `src/app/` (delegated read-only passes); discrepancies
  found are fixed in the doc, and genuine code bugs found are reported to
  the owner rather than documented as behavior.
- **Enforcement mechanism**: a standing rule in AGENTS.md ("Living docs
  stay current"), the same line in `.opencode/prompts/orchestrator.md` and
  `builder.md`, and a reviewer check in `.opencode/prompts/reviewer.md`.
  Every plan's checklist ends with an explicit docs-update item.

## Commit checklist

Items describe logical work units; commits require a separate user request.

1. [x] `docs/screens.md`: new living doc. One section per route — all 26
       under `src/app/` — each with: route path, purpose, what it presents
       (key elements, states, i18n via `t()`, theme tokens), trial gating if
       any (must go through `isUnlocked()`), navigation in/out, and which
       use case (UC-nn) it serves. Order: entry/onboarding, tab screens,
       then the rest. Verified against the code, not plan 005.
2. [x] `docs/user-flows.md`: verification pass against code. Fix anything
       stale in F1–F9; add missing flows found while cataloging screens
       (candidates: backfill from day view, attempt detail `/attempts/[id]`,
       day-end change, reminders setup, compare, import/export walk).
3. [x] `docs/use-cases.md`: verification pass. Fix stale UC entries; add
       UCs for anything a screen supports that no UC covers.
4. [x] `docs/known-limitations.md`: verification pass — each numbered
       limitation still true in code; append anything new found (append,
       never renumber).
5. [x] `AGENTS.md`: new rule under "Plan management" — "Living docs stay
       current: every plan's commit checklist ends with an item updating
       the affected living docs (`use-cases`, `user-flows`, `screens`,
       `known-limitations`, README) in the same commit as the work they
       describe; the orchestrator does not close a plan while they lag."
6. [x] `AGENTS.md`: new rule under "Agent setup" (or "Commit conventions"
       branches paragraph) — "One worktree per plan: after approval the
       orchestrator creates a git worktree + feature branch
       (`git worktree add ../75hard-NNN-slug -b feat/NNN-slug`), all edits
       land there, merge back to `main` with `--no-ff`, then remove the
       worktree. Never build two plans in the same checkout."
7. [x] `.opencode/prompts/orchestrator.md`: the spec template gains the
       mandatory trailing checklist item (docs refresh) so every future
       plan is born with it; the execution section gains the worktree
       workflow (create on approval, build there, merge, clean up); and a
       "Parallel delegation" section adopted from kuent's
       `../kuent/.opencode/prompts/orchestrator.md` — map independent vs
       dependent units, launch every independent unit in one tool block,
       list subagents and dependencies, dependent units wait — extended
       with: the approval reply must state the planned parallel agents
       (count, units, dependency order) before the owner approves.
8. [x] `.opencode/prompts/builder.md`: builder must tick the docs item
       together with the work, and must work in the plan's worktree, not
       the main checkout; `.opencode/prompts/reviewer.md`: reviewer flags a
       diff whose plan checklist lacks or lags the docs item, and flags
       edits made outside the plan's worktree.
9. [x] `README.md`: documentation layout table gains `docs/screens.md`;
       the "How agents work in this repo" section mentions the docs-fresh
       rule and the one-worktree-per-plan workflow, one line each.
10. [x] `npm run check` passes (docs-only change; confirms nothing else
        broke).
11. [ ] Cerebro: review plan 006 there.

Not in scope: app code, UI changes, plan 002/004 closure, new product
decisions.
