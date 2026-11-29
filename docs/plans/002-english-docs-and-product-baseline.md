---
plan: 002-english-docs-and-product-baseline
status: in-progress
created: 2026-11-28
scope: Bring this repo to kuent-level documentation parity (English only), seed the product decisions for the 75 Hard tracker; the product sketch, use cases and the MVP plan are deferred to a later cycle. Docs only — no application code.
---

# Plan 002 — English docs and product baseline

## Goal

The skeleton from plan 001 already matches kuent's layout (`docs/plans/`,
`decisions.md`, `use-cases.md`, `user-flows.md`, `known-limitations.md`).
What kuent has and this repo lacks is **content**: real decisions, populated
living docs, a README with product/stack/setup, and an AGENTS.md with real
commands and architecture. This plan fills the parts of that that are settled
for the 75 Hard challenge tracker (decisions, README, AGENTS.md), records the
English-only writing rule, and defers the product definition — use cases,
user flows and the product sketch — plus the MVP plan file (003) to a later
cycle (owner review, 2026-11-28).

All docs and writing in this repo are in **English** (owner decision,
2026-11-28).

## Research summary — kuent vs this repo

| Kuent has | This repo | Gap |
| --- | --- | --- |
| `decisions.md` with 35+ real ADRs | 2 scaffolding ADRs, stack TBD | Need product ADRs |
| `use-cases.md` UC-1…UC-12 populated | TBD placeholder | Need 75 Hard use cases |
| `user-flows.md` F1… populated | TBD placeholder | Need daily flows |
| `known-limitations.md` numbered, each with future fix | 2 TBD lines | Need real list |
| README: product pitch, stack, prerequisites, setup, scripts | agent notes + docs table | Need full README |
| AGENTS.md: commands, architecture, invariants | TBD placeholders | Fill when stack lands |
| Extra docs when justified (`design-system.md`, `performance/`) | none | Add later, only when a plan needs them |

## Owner decisions

Resolved 2026-11-28 (owner approval of this plan):

- **Writing language:** all docs, plans, commits and reports in **English**.
- **Fail semantics:** **strict** — any unchecked task at end of day fails the
  day; a failed day restarts the attempt at day 1; past attempts stay in
  history. Configurable leniency is out of scope for v1.
- **Stack:** deferred — owner will define the tech stack later. Plan 003 must
  present stack options, not pick one.

Still open (plan 003 must ask, not assume):

1. **Stack** — candidate A: reuse kuent's (Next.js 16 App Router + TypeScript,
   Supabase Postgres + Auth magic link + Storage for progress photos,
   Tailwind CSS 4 + shadcn/ui, Vercel). Candidate B: local-first (IndexedDB,
   no backend) — simpler, but no cross-device sync and photos bloat local
   storage.
2. **Users** — recommend single user per account, no sharing/groups/RLS
   scoping beyond owner-own rows. 75 Hard is an individual challenge.
3. **UI language** — English or Spanish (docs are English either way).
4. **Day boundary** — device-local calendar date (a day flips at local
   midnight) vs fixed timezone stored per user.
5. **Progress photos** — backend storage (depends on stack) vs local-only.

## Product sketch

TBD — use cases and the product sketch will be defined later (owner review,
2026-11-28).

## Commit checklist

1. [x] `docs/decisions.md`: record the resolved decisions — English-only writing
   rule and strict fail rule — as D03/D04 following the existing format
2. [x] `README.md`: product description (75 Hard tracker), how-agents-work
   section kept, docs table kept, stack section marked TBD
3. [x] `AGENTS.md`: record the English-only writing rule; Commands and
   Architecture stay `TBD (stack)` until the stack decision lands in plan 003
4. [x] `docs/use-cases.md`: use cases TBD — deferred by owner review
   (2026-11-28); they will be defined in a later cycle
5. [x] `docs/user-flows.md`: user flows TBD — deferred by owner review
   (2026-11-28); they will be defined in a later cycle
6. [x] `docs/known-limitations.md`: initial v1 limitation list, each entry with
   the likely future fix
7. [x] `docs/plans/003-mvp.md`: MVP plan deferred — it will be drafted later,
   once the product definition (use cases, product sketch) lands (owner
   review, 2026-11-28). No stack is picked.
8. [ ] Cerebro: add plan 002, review it there

Not in scope: any tech stack, database or other technical piece (`src/`,
`e2e/`, migrations, backend provisioning) — all of that is TBD and needs its
own plan and approval.
