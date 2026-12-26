---
plan: 038-publish-readiness
status: superseded-by-039
---

# 038 — Verify Hardline for publication

Prepare one normal-launch iPhone build with a working lifetime unlock and widget. This plan covers release checks and fixes. It does not authorize public submission, release, agreements, or legal declarations.

## Starting evidence

On December 23, 2026, App Store Connect listed version `1.0` with build `1` selected. TestFlight `1.0.1 (5)` from plan 037 is valid and in internal testing. Build 2 had a reported launch crash. Diagnostic builds 3 and 4 are excluded from release. The source at `dc14d96` does not contain the paywall changes at `07f0cfa`. The lifetime non-consumable is ready to submit. Deep validation flags a missing content rights answer and missing first-purchase attachment.

## Execution

After approval, create a dedicated worktree from `feat/037-testflight-release` on `fix/038-publish-readiness`. Keep existing branches and worktrees intact. Run up to three independent units together. One builder owns the StoreKit provider, paywall, localized copy and related tests. A second owns any demonstrated widget faults and contract tests. A third owns any reproduced startup issue and its tests. The coordinator owns shared state, versioning, integration, Apple checks and release records. Serialize changes to shared files. Have an independent reviewer check the integrated diff before packaging.

## Commit checklist

- [x] Verify the candidate against the exported IPA, live TestFlight record and source. Check normal launch, signatures, IDs, App Groups, HealthKit, privacy manifests, app icon, OS versions, device family, and embedded widget.
- [x] Reconcile paywall behavior. Require the exact product and a usable localized price. Test failure, retry, cancellation, pending, purchase, restore, persistence, and free sharing boundaries.
- [x] Verify widget decoding, empty and active states, progress changes, language, day rollover, and reset. Check launch, onboarding, check-in, photos, permissions, reminders, Health, Siri, sharing, settings, and data retention. Record simulator and real-device results separately.
- [x] Fix demonstrated blockers, run `npm run check`, check the listing, build both native targets, and review the resulting changes. If a replacement is needed, verify its signed archive and obtain upload authorization before distributing it through TestFlight.
- [ ] Confirm the exact candidate starts on the affected iPhone after upgrade, force-quit and restart. Verify widget refresh and Apple sandbox price, cancellation, purchase and restore on that build. Record any remaining gaps.
- [ ] Check listing locales, screenshots, public URLs, review information, pricing, availability, privacy, agreements, rights and first IAP. With owner authorization, align the editable listing and selected build and attach the first IAP to the same draft submission. Rerun deep validation. Stop before App Review.
- [ ] Update affected living docs and the release record with verified evidence, remaining owner decisions, and final build identity in the same commits as the changes.
