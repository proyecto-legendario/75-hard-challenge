# Hardline release readiness

[Plan 039](plans/039-free-app-store-release.md) covers the first public
release of [Hardline Challenge Tracker](https://appstoreconnect.apple.com/apps/6849701850/distribution).
Evidence recorded December 26–27, 2026 UTC. The iPhone app has one free version.
Sharing progress grids, milestones, photos and challenge files requires no
purchase, account or restoration.

## Current candidate

- iOS `1.0.1 (7)` uses the normal launch path, the original bundle ID
  `com.legendario.hardline` and the shared group `group.com.legendario.hardline`.
  The store module, launch listener, entitlement checks, purchase UI, product
  IDs and Keychain dependency are gone. There is no database migration or
  Keychain cleanup. An upgrade preserves the existing challenge and history.
- A clean `LANG=en_US.UTF-8 npm run prebuild` and the Release simulator build
  succeeded for Hardline and HardlineWidget with Xcode 27.3. Both the app and
  widget carry privacy manifests. The app uses iOS 16.4+, the widget iOS 17+.
- `npm run check` passed 23 suites with 288 tests. `node store/check-listing.mjs`
  passed all 12 fields. The release checker rejected build 6 for the
  retired product ID. The final checker also rejects its missing add-only
  Photos usage text. Do not submit that build.
- The iOS archive and export succeeded. The signed iPhone app and widget
  passed the profile, signature, entitlement, version and App Group checks.
  The exported JavaScript matched the archive. The compiled instructions
  matched the tested Release simulator build with startup diagnostics off.
  All 16 bundled privacy manifests declared no collection or tracking.
  The package contained no retired purchase ID, IAP module or test catalog.
- Apple received the 25,441,958-byte IPA at 02:56:12 UTC. Its delivery
  record matched the local byte count and MD5. The local SHA-256 was
  `3337ab9f9314dc696fab8a796f7281dfe0b842f9099011a7f042c2d0cb609555`.
- Reproduce the signed export check with
  `python3 store/check-ipa.py /path/to/Hardline.ipa 7`. Follow the
  [release guide](app-store.md) for signing, export and App Store validation.

## Simulator checks

On an isolated iPhone 17 simulator running iOS 27.2, English onboarding on
build 6 saved a 1 AM day end and a completed diet task. Installing build 7
in place preserved the same attempt ID, task log and 60-minute day end.
The upgraded app launched normally and showed the checked task.
The check-in and a second task log for a local photo survived a force-quit
and simulator restart. The photo picker imported a test image, and the photo
card opened and dismissed the share sheet without sending a copy.

The grid link opened the original design. The Day 1 link opened the
milestone card. Both displayed the iOS share sheet, cancelled without
sending anything and returned to an enabled Share button. The Day 1 card
opened and closed in English and Spanish. The Abstract design exported a
1080 × 1350 PNG. An earlier test timed out during a system dismissal
animation. The final simulator run passed grid, milestone and photo
cancellation and verified that the Share button became usable again.

The upgraded install saved the active grid, stopped the challenge, opened
that same attempt through Settings → Attempt history and saved its grid.
Both exports used the selected Abstract design. The two 1080 × 1350 PNGs
were byte-for-byte identical. Both log entries stayed with the archived
attempt. The shared widget summary changed to `none`.

A fresh Spanish install started Day 1, declined the reminder permission and
saved a Spanish 1080 × 1350 Abstract grid from Progreso with zero tasks
completed. On both installs, iOS requested add-only Photos access in
English. The packaged Spanish `InfoPlist.strings` contained the translated
permission text. Switching between same-height poster
designs had left Share disabled because the new design did not receive a
layout measurement. Each design now remeasures when selected. After the fix,
the simulator saved distinct 1080 × 1350 PNGs for Original, Abstract,
Sketch, Doomed, Editorial, Impacto and Nocturno, in that order. Each saved
file matched the selected style on visual inspection. The tests used
synthetic data. No cards were sent outside the simulator.

The medium Home Screen widget displayed Day 1 with four remaining tasks,
matching the two completed tasks in the App Group summary. Its reading and
exercise buttons opened the expected forms. Both dismissed without adding
records. The same URL routes passed separate launch and dismissal checks.
In Shortcuts, iOS listed Review Check-in, Check Progress, Log Reading and
Log Workout. Both logging shortcuts opened the corresponding forms. Check
Progress returned two of six tasks complete.

The current TypeScript widget summary passed through the Swift decoder
and widget model in 16 combinations of English and Spanish, light and
dark appearance, and no challenge, empty, partial and complete progress.
The check included the transition at the configured day end.

### Reproducing the native checks

Use only a disposable simulator named `Hardline 039 Verification`. The
runner checks its name and the installed build. Pass its UDID and one test
name per run, for example
`bash e2e/free-release-simulator.sh "$udid" test01SeedEnglishBuild6`.

1. Install a clean Release simulator build 6. Run `test01SeedEnglishBuild6`.
2. Install Release build 7 over build 6. Keep the same data container.
   Run `test04GridAndDayOneLinks`, `test05WidgetLinksOpenForms` and
   `test06ProgressPhotoSharesLocally` while the first attempt is active.
   Seed a test image in the simulator photo library for the photo check.
   With the attempt active, compare the medium widget to Today and try both
   widget buttons. Find Hardline in Shortcuts, open both log forms and
   compare Check Progress with the task count on Today.
3. Run `test02UpgradeAndShareEnglish`. It saves a grid to the simulator's
   photo library, ends the simulated attempt and saves its archived grid.
   The runner can accept an add-only Photos prompt on this simulator.
4. On a fresh install of build 7 on the disposable simulator, run
   `test03FreshSpanishGridSharing`. The test declines reminders and saves
   the Spanish grid locally. Keep real user data out of this simulator.
5. Run `test07AllGridDesignSets` after granting that simulator add-only
   access. Inspect the seven saved images against their selected designs.

## App Store Connect

- App `6849701850`, version `00629879-1dc7-43e4-a720-1d93d6d4ebfc`, retains
  `AFTER_APPROVAL` and 175 enabled territories. Apple returned zero customer
  price in all 175. The base price and 174 automatic prices showed no
  scheduled change or end date. New territories are enabled automatically.
  The pre-release states `CANNOT_SELL` and
  `AVAILABLE_FOR_SALE_UNRELEASED_APP` do not establish public availability.
- The owner approved permanent retirement of the only unused purchase,
  `com.legendario.hardline.lifetime` (`6850830020`). After checking the
  unsent draft and saving the configuration privately, the purchase version was
  detached and the product deleted. Apple now returns zero purchases and zero
  subscription groups. Apple does not allow reuse of a deleted product ID.
  No other payment provider was found in the app.
- Apple listed no custom product pages, product page experiments or in-app
  events. The TestFlight app description and shared review text contained
  no paid offer. Its only group is internal and has access to all builds.
  Existing internal builds and their test notes were left intact.
- The owner confirmed `DOES_NOT_USE_THIRD_PARTY_CONTENT`. Apple returned the
  confirmed value on readback. The review notes describe free sharing,
  widgets and optional workout imports. The review contact is populated
  and no demo account is required.
- The age declaration lists health or wellness topics and no medical
  or treatment information. Apple returned `TWELVE_PLUS` and `FOURTEEN`
  for Brazil. The age answers were left intact.
- `en-US`, `es-MX` and `es-ES` match [the listing](../store/listing.md).
  What’s New is blank for the first release. All 21 screenshots are
  `COMPLETE` and match the 14 local 1320 × 2868 RGB files in order and
  checksum. The first six assets per locale retained their IDs. Slide 7
  shows the actual build 7 milestone screen. Spain uses the Mexican
  Spanish images.
- The [English](https://hardlinetracker.com/#support) and
  [Spanish](https://hardlinetracker.com/es/#support) support anchors include a
  contact address. Both [English](https://hardlinetracker.com/privacy.html) and
  [Spanish](https://hardlinetracker.com/es/privacy.html) privacy pages responded
  with HTTP 200 and contain no purchase language. The public text covers
  on-device workout access. The [app policy](privacy-policy.md) also names
  the fields saved locally for the exercise log. The separate website plan
  owns that wording and should verify the published support mailbox.
  No website changes were made under this plan.

## App Review

Apple received **Hardline 1.0.1 (7)** on December 26, 2026 at
`05:00:34.733 UTC`. [App Review](https://appstoreconnect.apple.com/apps/6849701850/distribution/reviewsubmissions)
returned `WAITING_FOR_REVIEW` for submission
`46752510-2711-4ce2-a39b-d00f48c91743` and the iOS app version.
A separate status check confirmed receipt before the review decision.
The submission contains exactly one item, the iOS app. Automatic release
after approval is enabled.

- [Build 7](https://appstoreconnect.apple.com/apps/6849701850/testflight/ios/61dcfc9f-60b9-4095-bb1c-d4a43bf6aa05)
  replaced build 6 on the version. Apple reported a complete upload, a
  valid build eligible for the App Store, internal TestFlight availability
  and `usesNonExemptEncryption=false`. The submission and the version
  matched the verified build on readback. Commit `dfd99b5` contains the
  app and store assets.
- Deep validation of the signed IPA returned zero errors and zero
  blocking issues. The English marketing URL points to the dedicated
  product site at its root. The CLI could not verify web-only declarations.
  The signed-in App Store Connect pages provided the following evidence.
- The Free Apps Agreement was active in all 175 territories. The existing
  Paid Apps Agreement and related account reminders stayed unchanged.
  This release required no payment information. No tax form, banking
  record or agreement was changed as part of this work.
- Apple initially blocked the submission on three declarations. With
  the owner's confirmation, [App Privacy](https://appstoreconnect.apple.com/apps/6849701850/distribution/privacy)
  published **Data Not Collected**. Both China mainland answers were
  **No**. [App Compliance](https://appstoreconnect.apple.com/apps/6849701850/distribution/compliance)
  showed **Active** for Security Assessment and AI Generated or Synthetic
  Content. The existing EU trader and regulated medical device declarations
  were left unchanged.
- After the declarations were complete, Apple accepted the app into the
  draft. The submission check confirmed one ready item, the expected
  version, the signed build, the free prices, the three localizations,
  all screenshots and automatic release before submission.

### Review decision

At 03:43 UTC on December 27 the status monitor reported `REJECTED`.
Apple's review history confirmed one rejected iOS app version and the
existing submission now has `UNRESOLVED_ISSUES`. Build 7 remains attached.
No item has been marked resolved or sent back without a fix.

The signed-in [App Review thread](https://appstoreconnect.apple.com/apps/6849701850/distribution/reviewsubmissions/details/46752510-2711-4ce2-a39b-d00f48c91743)
identified **Guideline 2.1, Information Needed, New App Submission**.
Apple requested physical-device testing and a recording on the latest OS
that begins at launch and shows normal use. The reviewer also asked for the
app's purpose and audience, setup instructions, external services, regional
differences, rights or regulatory documentation if relevant, and any
purchasable features. Both the reply and App Review Notes must include the
information. The message identified no payment issue or specific app defect.

At 14:11 UTC on December 27, App Review Notes and the unsent reply draft
contained the [written answers](app-store.md#app-review-notes). The notes
matched on readback. Reopening the draft restored all 2,837 characters.
Both copies explain that the Progress grid can be shown during a recording
and the protected sharing preview should be tested separately with recording
and mirroring off. Review contact and login fields are unchanged.

No video is attached yet.
The remaining step is to test build 7 on a physical iPhone, verify the
[recording](app-store.md#guideline-21-recording), attach it in both places
and identify it in item 1 before sending the approved reply. Apple directs
developers to [reply in the existing thread](https://developer.apple.com/help/app-review/after-submitting-for-review/review-status)
for an information-only request. The submission is still open, and the
automatic release setting remains in place.

### Public availability

At 07:47 UTC on December 27, Apple returned no US, Mexico or Spain listing.
The three public product URLs returned HTTP 404. Verify the public version,
price, storefront availability and product link after approval. The website
is managed separately.

## Earlier releases and physical-device evidence

No physical iPhone was connected for the build 7 tests. The owner
verified that `1.0.1 (5)` opened on the affected iPhone after
upgrade, force-quit and device restart. This is the last confirmed physical
device result. The crash on `1.0.0 (2)` was not isolated to a specific call.
Builds 3 and 4 used the diagnostic startup path. Build 5 predates the widget
privacy manifest. [Build 6](https://appstoreconnect.apple.com/apps/6849701850/testflight/ios/434bc9ff-4353-44df-a6ca-c66784949d17)
was valid for TestFlight and included paid sharing. Its SHA-256 was
`a7ec8705ee6ae3968aaf5106c7261296da9f084d86eabcef0d1ab47b4411406e`.

[Plan 038](plans/038-publish-readiness.md) records the preceding release
work. Its simulator exercises included the widget gallery and refresh,
shortcuts, manual task logging after denied permissions, and preserving
history after ending an attempt. Recheck normal launch, local data,
physical widget refresh, camera, spoken Siri, Health access and grid capture
protection on the current TestFlight build. Simulator results do not
establish those device-specific outcomes.
