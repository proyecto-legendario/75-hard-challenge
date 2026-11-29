---
plan: 004-doc-reinforcement
status: in-progress
created: 2026-11-28
scope: Reinforce documentation for its three audiences — humans (README), agents (AGENTS.md, .opencode prompts), and decision readers (decisions.md) — with stack-agnostic product invariants. No application code; plan 003 stays blocked on the stack.
---

# Plan 004 — doc reinforcement

## Goal

The docs from plan 002 describe the product; this plan makes them carry the
product's rules to whoever reads them. Three audiences:

1. **Humans** — README gains the challenge-rules section so the repo explains
   the product without reading plan files.
2. **Agents** — `AGENTS.md` and `.opencode/prompts/*` carry the
   stack-agnostic product invariants (D03–D07) instead of bare `TBD`
   placeholders, so any agent session enforces the right semantics before a
   stack exists.
3. **Decisions** — `docs/decisions.md` gains an index table at the top so the
   log is navigable as it grows; supersede workflow stays as written.

Scope guard: nothing here touches `src/`, `e2e/`, migrations, or the stack
decision. Plan 003 remains in-progress and blocked on the stack (D02).

## Owner decisions

- None new. This plan applies decisions D03–D07 already recorded; it creates
  no product decisions of its own.
- Plan 003 stays approved, untouched except a blocked-status note; its
  checklist stays empty until the stack lands.

## Commit checklist

Items describe logical work units; commits require a separate user request.

1. [x] `README.md`: add "The challenge" section — the five daily tasks and the
   strict fail rule (D04), linking to `docs/use-cases.md` as the canonical
   detail; keep stack section TBD.
2. [x] `AGENTS.md`: add a "Product invariants (stack-agnostic)" section —
   English-only writing (D03), strict fail rule (D04), individual accounts
   (D05), bilingual UI through a locale dictionary, no hard-coded UI strings
   (D06), day boundary local device midnight (D07). Commands/Architecture
   stay `TBD (stack)`.
3. [x] `.opencode/prompts/orchestrator.md`, `builder.md`, `reviewer.md`,
   `locator.md`: replace the `TBD (stack)`-only invariant placeholders with
   the same stack-agnostic product invariants (D03–D07); stack lines remain
   `TBD (stack)` until the stack decision lands in a future plan.
   Deviation: `reviewer.md` and `locator.md` carried no `TBD (stack)`
   invariant placeholders, and `reviewer.md` already checks "violations of
   the invariants recorded in `AGENTS.md`" — both left unchanged.
4. [x] `docs/decisions.md`: add an index table (id, title, status, date) between
   the intro and the Format section; keep entries append-only.
5. [x] `docs/plans/003-mvp.md`: add a blocked note — "Execution deferred: every
   checklist item blocks on the stack decision (D02, owner TBD)." — without
   touching the checklist.
6. [x] `AGENTS.md`: point Active plan at 004 once approved; note 003 approved
   but stack-blocked.
7. [ ] Cerebro: review plan 004 there (with plan 002's outstanding review).

Not in scope: stack choice, app implementation, `.opencode/opencode.jsonc`
permissions, model roster.
