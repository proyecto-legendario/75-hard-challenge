---
plan: 008-free-core-paid-sharing
status: superseded-by-013
created: 2026-12-05
scope: entitlement pivot per D13 — free tracking, one-time unlock gates sharing
reviewer: @Drakjoakas (Joaquín Sandoval)
---

# 008 — Free core, paid sharing (D13)

## Goal

Ship the D13 monetization model before the January window: tracking is
free forever, no trial, and a one-time non-consumable unlock gates
**sharing** (progress-photo, milestone and grid cards). Duo challenges
join the same unlock later, in their own plan. The gate mechanism from
D12 survives unchanged: everything locked goes only through
`isUnlocked()` — only **what** it gates flips (check-ins/challenges →
sharing).

## Owner decisions (taken 2026-12-05, logged as D13)

- Free forever, no trial, no first-launch countdown.
- Gate **all** sharing (watermark-hybrid alternative declined).
- Duo challenges out of scope here; plan 009 designs them under D10
  (no network — a local design, not a shared backend).
- Unlock price set in App Store Connect, suggested $9.99–$14.99; not a
  code concern (product id stays in `src/config/product.json`).

## Non-goals

- Duo/group challenges (plan 009).
- Any backend or network (D10 stands).
- Marketing landing page (separate plan).
- App Store Connect product setup (owner does it per
  `docs/app-store.md`).

## Commit checklist

1. `src/entitlement/`: state machine becomes `free | purchased`; drop
   `trial_active` / `trial_expired`; no first-launch Keychain date;
   `isUnlocked()` stays the only gate. Missing Keychain value reads as
   `free` (safe default for existing installs).
2. Un-gate check-ins, new challenges and custom challenge creation.
3. Gate sharing behind `useUnlocked` / `useGate`: photo share, milestone
   card, grid card.
4. Paywall UI at the share action: one modal/screen, bilingual via `t()`
   (D06), theme tokens only, no raw colors/fonts.
5. Remove trial UI: countdown, expiry notice, trial-specific dev-tools
   simulation.
6. `src/config/product.json`: remove trial fields.
7. Tests: rewrite the entitlement suite (free forever, purchase
   persists, reinstall, share gate on/off); remove trial-countdown and
   trial-expiry tests; update gated-feature tests. `npm run check`
   green (typecheck + lint + prettier + jest).
8. StoreKit sanity: non-consumable purchase path works with
   `EXPO_PUBLIC_MOCK_STORE=1`; widget summary unaffected.
9. Docs refresh in the same commit: `AGENTS.md` product-invariant line
   D12 → D13; `README.md` pricing blurb ("Free for a 10-day trial…");
   `docs/app-store.md`; `docs/use-cases.md`; `docs/user-flows.md`;
   `docs/screens.md`; `docs/known-limitations.md` (trial-related items).
   `docs/decisions.md` and `docs/marketing/strategy-map.md` already
   reflect D13 (pre-plan).

## Risks

- App Store review: free app + non-consumable IAP is standard; no new
  capability needed.
- Existing v1 testers: their Keychain trial state becomes inert; the
  safe default (`free`) handles it.
- The trial-expiry-during-Hard-attempt trade-off in
  `docs/known-limitations.md` disappears with the trial itself.

## Planned parallel split (after approval)

Worktree `../75hard-008-free-core-paid-sharing`, branch
`feat/008-free-core-paid-sharing`.

- **Unit 0 — locator** (read-only): map every trial, gate, trial-UI and
  share touchpoint in `src/` (entitlement, state, routes, services,
  i18n, dev tools).
- **Unit A — builder** (entitlement machine): checklist items 1, 6, 7's
  entitlement part. No UI.
- **Unit B — builder** (UI gates + paywall + cleanup): checklist items
  2, 3, 4, 5, 7's gate tests. Builds against `isUnlocked()`'s stable
  interface, so B starts in parallel with A, not after it.
- **Unit C — reviewer** after A + B: diff review against D13 and the
  repo invariants, then `npm run check` gate.
