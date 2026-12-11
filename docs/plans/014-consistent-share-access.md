---
plan: 014-consistent-share-access
status: in-progress
created: 2026-12-09
scope: consistent sharing access and bilingual labels
---

# 014 — Consistent sharing access

## Goal

Apply the grid-only unlock described in plan 013 consistently and clarify
what each share action produces. Depends on plan 013's entitlement model.
Confirm the grid-only product policy when approving this plan.

## Current behavior

The simulator report shows that Today offers “Compartir Día 1” and the
Progress grid action opens the paywall. These are different cards. In this
checkout, Today and Progress both route milestone cards to
`/share?kind=milestone`. Today's challenge-completion action also opens
`/share?kind=grid` with the completed attempt ID. Plan 013 names Progress
and attempt details as grid entry points but omits this completion action.
The current checkout's Progress button routes directly to the share
composer, so the reported paywall must be verified on the integration build.

## Proposed sharing flow

```mermaid
flowchart TD
    Today["Today"] -->|Share Day N| Milestone["Milestone card"]
    Progress["Progress"] -->|Share Day N| Milestone
    Photos["Photos"] -->|Share photo| Photo["Photo card"]
    Today -->|Share completed challenge grid| Unlock
    Progress -->|Share progress grid| Unlock
    History["Attempt details"] -->|Share attempt grid| Unlock
    Unlock{"Lifetime unlock active?"}
    Unlock -->|Yes| Grid["Grid preview for selected attempt"]
    Unlock -->|No| Paywall["Grid sharing paywall"]
    Paywall -->|Purchase or restore succeeds| Grid
    Paywall -->|Cancel| Back["Return to original screen"]
    Milestone --> Sheet["iOS share sheet"]
    Photo --> Sheet
    Grid --> Sheet
```

## Commit checklist

- [ ] Compare Today, Progress, and attempt details on the build with plan
      013 integrated. Record the card type and entitlement behavior at each entry.
- [x] Enforce the unlock through `isUnlocked()` at the shared grid composer
      before showing or exporting the grid. Cover current and archived attempts,
      including Today's completion action and direct navigation to the composer.
      Require explicit valid card types so invalid milestone parameters cannot
      fall through to grid generation. Preserve the original attempt when the
      user completes the purchase and returns to share.
- [x] Clarify the English and Spanish labels in Today and Progress. Identify
      the day action as a milestone card and make the grid's paid status clear to
      free users before they tap it. Use the same terminology in attempt details
      and the paywall.
- [ ] Run `npm run check` and verify in the simulator with a free and an unlocked
      purchase state using the mock store. Milestone cards from both tabs and
      photo sharing open the share sheet in both states. Current, archived, and
      completed-attempt grids show the paywall in the free state and export the
      selected attempt in the unlocked state. Verify cancel and purchase return,
      plus the English and Spanish labels.
- [x] Update affected living docs in the implementation commit, including
      the sharing behavior in `docs/use-cases.md`, `docs/user-flows.md`, and
      `docs/screens.md`. Reconcile the pricing wording in `README.md` and
      `docs/known-limitations.md` if it differs from the shipped behavior.
