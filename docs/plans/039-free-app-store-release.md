---
plan: 039-free-app-store-release
title: Ship Hardline as a completely free iPhone app
status: in-progress
created: 2026-12-25
---

# 039 — Ship Hardline as a completely free iPhone app

One app, one price of zero, all features included. A first-time user can share
any eligible grid offline without a store account, purchase, or restore step.
Keep the current app identity, existing data and automatic release after
approval. Submit the app alone. Do not enter tax or bank details.

## Verified starting point

At 01:04 UTC on December 26, App Store Connect reported the following for
[Hardline Challenge Tracker](https://appstoreconnect.apple.com/apps/6849701850/distribution).

- App `6849701850` (`com.legendario.hardline`), iOS `1.0.1`, is in
  `PREPARE_FOR_SUBMISSION` with release type `AFTER_APPROVAL`. The selected
  and newest build is `6`, valid and eligible but still containing the paywall.
- All 175 configured storefronts have zero customer price. All report
  `CANNOT_SELL` and `AVAILABLE_FOR_SALE_UNRELEASED_APP`. Investigate that
  separately from price. No subscription groups exist.
- The only purchase, `com.legendario.hardline.lifetime` (`6850830020`),
  is `READY_TO_SUBMIT`. Its version is the only item in unsent draft
  `46752510-2711-4ce2-a39b-d00f48c91743`. There is no app version in it.
- Deep validation flags `content_rights.missing` and
  `iap.first_type_app_version_attachment`. Web-only agreements and privacy
  publication remain unverified. The build 6 record also reported two
  unnamed compliance requirements. Check their current names and status.

## Approval and boundaries

This app-only plan replaces the paid-sharing decision in D14 and the pending
purchase work in 038. Preserve evidence from 035–038 and leave unrelated
plans, worktrees, account data and projects untouched. A separate plan owns
the website. Check the listed public URLs without editing or deploying the
site. The owner requested submission and availability on approval. Do not
submit an old build or a purchase.

The owner explicitly approved permanent deletion of the unused purchase and
confirmed the app does not contain, show or access third-party content.
Verify the exact app, ID, draft, state and lack of prior sales or
approval again, save the configuration privately, then delete only this
unreleased purchase after detaching it from the draft. Its product ID cannot be
reused. If Apple refuses deletion, remove it from sale in all territories,
keep it out of review, and verify the free app can proceed. Preserve all app,
team, signing, TestFlight and transaction history. If facts have changed,
reconcile them before acting.

Apple permits free distribution under the Developer Program agreement.
Accepting a Paid Apps Agreement cannot be undone in App Store Connect.
Inspect [Business](https://appstoreconnect.apple.com/business) for the
actual free agreement, paid agreement and compliance states. Do not sign,
renew or terminate agreements, submit financial information, remove account
records, infer legal rights or declare trader status from price. Report any
remaining account requirement separately. Obtain the owner's factual answers
for legal declarations and use a signed-in session where Apple requires one.

## Work split and order

After approval, create `../75hard-039-free-app-store-release` on
`feat/039-free-app-store-release` from the verified 037 release line
(`dc14d96`, a descendant of the current main). Compare against current
origin and incorporate the relevant uncommitted 038 files into this new tree
without changing the source checkout. Retain normal launch, Health permission
handling, modal dismissal, localized policy links, widget privacy manifest,
release checks and applicable tests. Do not transplant the old purchase flow.
Keep this plan in cerebro. Replace the obsolete build 6 purchase tests with
free grid exports on a clean install and after upgrade.

Run three builders concurrently with the coordinator. Release work starts
as each dependency clears. Only the coordinator writes to Apple.

| Owner                 | Scope                                                                                           | Ready when                                                                                                                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A, app UI             | Sharing screens, routes, Settings, paywall UI, English and Spanish strings, sharing regressions | Active and archived grids use the system share sheet without purchase prompts or locked previews. Preserve actual milestone, photo and user privacy rules.                                   |
| B, runtime            | Entitlement modules, app state, diagnostics, product config, native dependencies and tests      | No purchase service, startup listener, mock store, price lookup, Keychain dependency or IAP plugin remains. Existing tracking data opens unchanged.                                          |
| C, store materials    | Listing source and checks, screenshot template, captures and images, store README               | Both languages match the free release. Reuse unaffected artwork, regenerate affected slides and check all 21 positions across three locales.                                                 |
| Coordinator           | Release baseline, version, docs, archive checks, Apple and integration                          | Test both targets, reconcile the store, verify each external change and record evidence without secrets.                                                                                     |
| Independent reviewers | Each available diff, then combined release evidence                                             | Review the first finished unit while others run. Check for old gates, data loss, misleading copy, stale artifacts and submission mistakes. Resolve findings before publishing affected work. |

## Commit and release checklist

- [x] Record approval, create worktrees, preserve the relevant 038 fixes and
      tests, and verify the baseline. Update D14 and the active product rules.
- [x] Remove the store flow from both languages, runtime, diagnostics, imports,
      mocks, plugins and dependency lockfile. Preserve plan 030's grid modal
      capture protection, including photo backgrounds and failure recovery.
      Retain user-initiated sharing and nonpayment eligibility checks. Never
      erase a keychain or user database on upgrade.
- [x] Cover free sharing from Progress, History and direct links, plus photo
      and milestone cards. Test fresh install and upgrade, dismissal, relaunch,
      saved progress, custom day boundary, permission denial, widget and
      shortcuts. Record simulator and physical-device evidence separately,
      including cold launch after upgrade, force-quit and device restart.
- [x] Update the app policies, reviewer notes, `en-US`, `es-MX` and `es-ES`
      listing, and any affected screenshots, including slide 7. Inspect all
      21 slots against 14 local files, using `es-MX` for both Spanish locales.
      Verify support and privacy URLs. Report site discrepancies separately.
- [x] Run `npm run check`, `node store/check-listing.mjs`, independent
      review and a clean iOS prebuild. Build the app and widget. Archive and
      export `1.0.1 (7)` or the next unused number with diagnostics off.
      Invert the old SKU assertion in `store/check-ipa.py`. Verify the IPA's
      signing, version, app group, manifests, device family, shortcuts,
      normal launch configuration and absence of commerce code and catalog.
- [ ] Recheck Apple state, detach the purchase and retire it as approved.
      Confirm zero prices, no other purchase offering or subscription, and no
      IAP left in review. Inspect Business, free distribution eligibility,
      territory restrictions and any other Hardline billing integration.
- [ ] Upload the verified IPA, wait for processing, verify Apple’s build ID
      and eligibility, then select that exact build. Recheck export compliance,
      privacy publication, rights, age rating, review contact, no-login
      instructions, screenshots, URLs, any required regional declarations
      and the automatic release setting. Resolve specific blockers with the
      owner where necessary. Do not silently restrict countries.
- [ ] Run `asc validate --app 6849701850 --version 1.0.1 --deep --check-urls --ipa <export>`.
      Verify the draft contains only the intended iOS version. Submit for
      App Review, record Apple's timestamp and status, and follow up on review
      feedback. Verify distribution and public price independently. Report
      the working App Store URL for the separate website plan.
- [ ] Update affected living docs, release evidence, plan statuses and
      checklists alongside the corresponding changes. Run the repo's checks
      before commits, push feature branches, merge completed work with
      `--no-ff`, push main and remove only completed, merged worktrees.

## Apple references

[Agreements](https://developer.apple.com/help/app-store-connect/manage-agreements/sign-and-update-agreements/)
and [payment tax forms](https://developer.apple.com/help/app-store-connect/manage-tax-information/provide-tax-information/)
explain the difference between free distribution and receiving proceeds.
[Purchase identifiers](https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-information/)
and the [deletion API](https://developer.apple.com/documentation/appstoreconnectapi/delete-v2-inapppurchases-_id_)
govern retiring the unused purchase. [Content rights](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/),
[trader status](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/),
[App Privacy](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/)
and [submission](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/)
remain separate checks.
