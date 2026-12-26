# Hardline App Store release guide

[Hardline Challenge Tracker](https://appstoreconnect.apple.com/apps/6849701850/distribution)
has one free iPhone version. The regional price is zero. All features,
including grid sharing, work without a purchase or a Hardline account.
See [the release record](release-readiness.md) for the current candidate
and [store materials](../store/README.md) for the three localizations.

## Distribution

Keep an active Apple Developer Program membership and the applicable free
distribution agreement. Apple requires its [Paid Apps Agreement](https://developer.apple.com/help/app-store-connect/manage-agreements/sign-and-update-agreements/)
for paid apps or purchases. This release has neither. Do not add a purchase
to the draft, request payout setup or submit [payment tax information](https://developer.apple.com/help/app-store-connect/manage-tax-information/provide-tax-information/).
An earlier agreement may still appear in Business. Apple says acceptance
cannot be undone. Resolve any separate compliance requests with the owner.

1. Confirm the app ID, editable version and next unused build number.
   Leave `EXPO_PUBLIC_STARTUP_DIAGNOSTICS` unset. Set `APPLE_TEAM_ID`,
   then run `npm run check`, `node store/check-listing.mjs` and
   `LANG=en_US.UTF-8 npm run prebuild`.
2. Archive both targets from `ios/Hardline.xcworkspace` with the Hardline
   scheme in Release. Export for the App Store. Verify
   `python3 store/check-ipa.py /path/to/Hardline.ipa <build-number>`,
   the release flags and the two target signatures before uploading.
3. Wait for a valid App Store eligible build. Select the verified build on
   the matching version. Recheck all locales, URLs and review details.
   Publish the App Privacy responses after verifying all app dependencies.
   Confirm rights, age rating, export compliance, regional declarations,
   pricing, availability and automatic release. Keep What’s New blank on
   the first public version.
4. Run `asc validate --app 6849701850 --version 1.0.1 --deep --check-urls --ipa <export>`.
   The public API cannot establish all web-only declarations. Check the
   actual draft in Apple. Only the current iOS app version belongs in it.
   Verify the submitted timestamp and status, then check public availability
   separately from submission.

## Data practices

Apple's [App Privacy definitions](https://developer.apple.com/app-store/app-privacy-details/)
exclude data processed only on device. Hardline has no developer server,
advertising, tracking or analytics. The published label is **Data Not Collected**.

| Data                                                    | Where it is used                                           |
| ------------------------------------------------------- | ---------------------------------------------------------- |
| Challenges, attempts, settings, notes, books, check-ins | Local SQLite database                                      |
| Progress photos                                         | Private files with location metadata removed               |
| Optional Apple Health workouts                          | Read-only import into the local exercise log and checklist |
| Widget and shortcut summary                             | App Group storage shared on this iPhone                    |
| Exported images or challenge files                      | iOS share sheet at the user's request                      |

Camera, reminders and workout access are requested in context. The library
uses the system picker. Choosing Save Image in the share sheet requests
add-only access to Photos. Settings opens the localized [English](https://hardlinetracker.com/privacy.html)
or [Spanish](https://hardlinetracker.com/es/privacy.html) policy. Check
both destinations against the [app policy](privacy-policy.md).

## Signing and manifests

Use the registered app ID `com.legendario.hardline` and extension ID
`com.legendario.hardline.progresswidget`. Both distribution profiles need
`group.com.legendario.hardline`. The app uses HealthKit for read-only workout
access and the Push Notifications entitlement required by expo-notifications
for its local reminders. See [known limitation 24](known-limitations.md).
The app privacy manifest comes from `app.config.ts`. The widget includes
`targets/widget/PrivacyInfo.xcprivacy`. Both declare the shared UserDefaults
reason `1C8F.1`. Never commit profiles, keys or the generated `ios/` tree.

## App Review notes

> Hardline works offline without an account. All features are free.
> Start a challenge, open Progress, tap Share progress grid, choose a design,
> and tap Share to open the iOS share sheet. You can cancel without sending
> anything. Settings > Attempt history also lets you share earlier attempts.
>
> To test the widget, add Hardline to the Home Screen and complete a task in
> Today. The medium widget also opens the reading and workout forms.
>
> Apple Health is optional. In Settings > Apple Health, turn on workout
> imports to update the local exercise log and check off matching tasks.
> Hardline never writes to Apple Health. Declining permissions does not
> prevent manual tracking.
