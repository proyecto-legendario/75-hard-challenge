---
plan: 009-marketing-foundation
status: superseded-by-011
created: 2026-12-05
scope: product-marketing context doc plus ASO, ASA and paywall copy packages — all doc deliverables, no app code
reviewer: @Drakjoakas (Joaquín Sandoval)
---

# 009 — Marketing foundation: positioning doc + store/ads/copy packages

## Goal

Create the shared marketing context and the three copy packages the
January push consumes. Everything downstream — landing copy (plan 010),
App Store listing, Apple Search Ads, the D13 paywall — reads
`.agents/product-marketing.md`, so this plan lands first.

All four deliverables are documents. No `src/` changes. Store setup in
App Store Connect / ASC Ads stays with the owner.

## Owner decisions (defaults apply unless changed at approval)

- Monetization copy follows D13 (free core, unlock gates sharing).
- ASO and ASA cover US storefront first, MX + ES as second ad groups
  (measured geography in `docs/marketing/search-demand.md`).
- Paywall copy feeds plan 008 unit B; strings land in `src/i18n` only
  when 008 is approved and runs.
- Reddit floor stays a human routine — no plan automates it
  (authentic-participation rule; bulk agent posting is spam and
  backfires).

## Commit checklist

1. `.agents/product-marketing.md` v1 — auto-draft from the repo and
   this conversation's decisions: one-liner, audience, competitor
   landscape (official, Reset75, BeHard, Her 75, Pure 75, Coty),
   differentiation (one-time unlock, on-device, bilingual, data-driven
   difficulty), customer language, brand voice, proof points, goals,
   Paid Ads section (ASA: budget $20–30/day, breakeven CPI gate from
   `strategy-map.md`, agent may draft/recommend, may not touch the
   account). Changelog: v1 initial.
2. `docs/marketing/aso-listing.md` — App Store package, EN + ES:
   app name + subtitle options, the 100-char keyword field, description,
   screenshot shot-list (order, captions, before/after proof per
   `docs/screens.md` routes), promotional copy.
3. `docs/marketing/asa-plan.md` — campaign structure: exact-match
   campaign; ad groups: direct (EN), variants, competitor, free-intent,
   Spanish (MX + ES storefronts); keyword lists + negatives from the
   keyword tiers in `search-demand.md`; budget pacing to the measured
   curve (Dec 26 – Mar 15 heavy, dark Oct–Nov); the unlock-revenue gate
   rule; naming convention.
4. `docs/marketing/paywall-copy.md` — D13 paywall: headline, body,
   price framing, CTA, objection lines ("why pay to share?"), EN + ES.
   Written to be lifted into `t()` keys by plan 008 unit B.
5. Docs refresh (same commit): link the four deliverables from
   `docs/marketing/strategy-map.md` (channels table and open
   decisions); note in `README.md` documentation layout that
   `docs/marketing/` now carries store/ads packages.

## Planned parallel split (after approval)

Worktree `../75hard-009-marketing-foundation`, branch
`feat/009-marketing-foundation`.

- **Unit A — builder**: checklist item 1 (the context doc). First and
  alone — everything else reads it.
- **Units B, C, D — three builders in parallel** after A's report:
  items 2, 3, 4 (ASO, ASA, paywall copy). No shared files.
- **Unit E — reviewer** after B–D: consistency pass against the
  context doc, D13, the measured data in `search-demand.md`, and the
  trademark rule (no "75 Hard" claims beyond factual references).
  `npm run check` gate (docs-only change, still must pass).
