---
plan: 013-grid-share-paywall
status: done
created: 2026-12-08
scope: monetization pivot — free app forever, one-time unlock gates only the progress-grid share; supersedes plan 008 and narrows D13 (logged as D14)
reviewer: @Drakjoakas (Joaquín Sandoval)
---

# 013 — Grid-share-only paywall (D14)

## Goal

Ship the monetization model the owner set on 2026-12-08: the app is free
forever, no trial, and the one non-consumable lifetime unlock gates
**only sharing the progress grid to social media**. Everything else —
check-ins, challenge creation, restart, photo share, milestone cards,
widgets, export/import — is free. The gate mechanism survives from
D12/D13: everything locked goes only through `isUnlocked()`; only **what**
it gates flips (check-ins/challenges → grid share).

This supersedes plan 008 (proposed 2026-12-05, never executed) and
narrows D13, which gated all three share surfaces (photo, milestone,
grid). The owner's 2026-12-08 decision keeps only the grid card paid;
photo and milestone sharing become free. Logged as D14.

## Owner decisions (taken 2026-12-08)

- Free forever, no trial, no first-launch countdown, no Keychain
  first-launch date.
- **Only** "Share progress grid" is gated (both entry points:
  `src/app/(tabs)/progress.tsx` and `src/app/attempts/[id].tsx`).
- Photo sharing and milestone cards are free (narrows D13, which had
  them gated).
- Duo challenges stay out of scope; when a later plan ships them they
  join the same unlock (D13 wording survives into D14).
- Gate only through `isUnlocked()` (D12 mechanism, restated by D13).
- Unlock price set in App Store Connect; not a code concern (product id
  stays in `src/config/product.json`).

## Non-goals

- Duo/group challenges (a later plan, under D10: local design, no network).
- Any backend or network (D10 stands).
- App Store Connect product setup (owner does it per `docs/app-store.md`).
- Marketing copy changes outside the app (the landing site lives in the
  `hardline-webpage` repo).

## Current state (verified 2026-12-08)

The app still runs the full D12 model: trial countdown
(`src/entitlement/machine.ts`, `keychain.ts`), trial UI strings in
`src/i18n/en.ts`/`es.ts` (`trial.*`, `paywall.trialHeadline_*`,
`onboarding.trialNote`), trial dev-tools (`dev.trial`, `dev.expireTrial`,
`dev.resetTrial`), trial fields in `src/config/product.json`
(`entitlement.trialDays`, `paywallNoticeDays`), and `useGate` gating
check-ins and challenges in `src/app/(tabs)/today.tsx`,
`src/app/(tabs)/photos.tsx`, `src/app/challenges/index.tsx`,
`src/app/restart.tsx`, `src/features/DayChecklist.tsx`,
`src/features/useActionFeedback.ts`. The grid-share buttons
(`progress.shareGrid`) exist in `src/app/(tabs)/progress.tsx` and
`src/app/attempts/[id].tsx` and are currently **not** gated.

## Commit checklist

1. [x] `docs/decisions.md`: append D14 (free core, grid-share-only unlock;
       supersedes D13; index row + entry). Mark plan 008
       `status: superseded-by-013`.
2. [x] `src/entitlement/`: state machine becomes `free | purchased`; drop
       `trial_active` / `trial_expired` and the first-launch Keychain date;
       `GatedFeature` narrows to the grid share; `isUnlocked()` stays the
       only gate. Missing Keychain value reads as `free` (safe default for
       existing installs).
3. [x] Un-gate check-ins, new challenges, custom challenge creation, restart
       and photo share: remove `useGate` calls in `today.tsx`, `photos.tsx`,
       `challenges/index.tsx`, `restart.tsx`, `DayChecklist.tsx`,
       `useActionFeedback.ts`.
4. [x] Gate the grid share in `progress.tsx` and `attempts/[id].tsx` behind
       `useGate` / `isUnlocked()`; milestone cards and photo share stay free.
5. [x] Paywall UI at the grid-share action only: existing `/paywall` route
       with `reason: 'share'`; copy sells grid sharing, not check-ins;
       bilingual via `t()` (D06), theme tokens only (THEMING.md).
6. [x] Remove trial UI: countdown banner, expiry notice,
       `onboarding.trialNote`, trial paywall headlines, trial dev-tools
       simulation (`dev.trial` group), `settings.trialEnded`.
7. [x] `src/config/product.json` + `src/config/app.ts`: remove trial fields
       (`trialDays`, `paywallNoticeDays`); keep product id and app group.
8. [x] Tests: rewrite the entitlement suite (free forever, purchase persists,
       reinstall reads `free`, grid-share gate on/off); remove
       trial-countdown and trial-expiry tests; update gated-feature tests.
       `npm run check` green (typecheck + lint + prettier + jest).
9. [x] StoreKit sanity: non-consumable purchase path works with
       `EXPO_PUBLIC_MOCK_STORE=1`; widget summary unaffected.
10. [x] Docs refresh in the same commit as the work: `AGENTS.md` product
        invariant line (D12 wording → D14); `README.md` pricing blurb;
        `docs/app-store.md`; `docs/use-cases.md`; `docs/user-flows.md`;
        `docs/screens.md`; `docs/known-limitations.md` (trial items).
        `docs/decisions.md` already carries D14 from item 1.

## Risks

- App Store review: free app + non-consumable IAP is standard; no new
  capability needed.
- Existing v1 testers: their Keychain trial state becomes inert; the
  safe default (`free`) handles it. Anyone who already purchased keeps
  the unlock via StoreKit restore.
- The trial-expiry-during-Hard-attempt trade-off in
  `docs/known-limitations.md` disappears with the trial itself.
- Free photo/milestone sharing means the app's share surfaces no longer
  all market the unlock; the grid card (the flagship surface) still
  does.

## Planned parallel split (after approval)

Worktree `../75hard-013-grid-share-paywall`, branch
`feat/013-grid-share-paywall`.

- **Unit 0 — locator** (read-only): map every trial, gate, trial-UI and
  share touchpoint in `src/` (entitlement, state, routes, services,
  i18n, dev tools) so units A and B get exact file lists.
- **Unit A — builder** (entitlement machine + config): checklist items
  1, 2, 7, 8's entitlement part. No UI.
- **Unit B — builder** (UI gates + paywall + trial-UI removal):
  checklist items 3, 4, 5, 6, 8's gate tests. Builds against
  `isUnlocked()`'s stable interface, so B starts in parallel with A,
  not after it.
- **Unit C — reviewer** after A + B: diff review against D14 and the
  repo invariants, then the `npm run check` gate.
