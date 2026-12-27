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

## Guideline 2.1 recording

Test the selected build on a physical iPhone running the latest iOS.
Use TestFlight to verify the version and build before recording. Use sample
data, silence notifications and keep private photos, health records and
contact suggestions out of view. Preserve existing attempts and history.

Start [Screen Recording](https://support.apple.com/en-us/102653) on the Home
Screen. Launch Hardline, complete setup if prompted, check off a task and add
a sample note. Open Progress to show the grid, scroll to Share progress grid
and leave the button visible. Open Settings, then Challenges and Create to
show how to define a private challenge. Stop recording.

Test sharing separately with recording and mirroring off. The iPhone
[grid preview](../src/app/share.tsx) uses capture protection and can appear
black during a recording. Tap Share progress grid, choose a design, tap
Share and cancel the system sheet. Check the video for personal data and
confirm the device, iOS version and test outcome. Simulator recordings
cannot satisfy this request.

Attach the verified recording to App Review Information and the
[reply](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/reply-to-app-review-messages/).
Identify the file, device and OS in item 1 of both copies below. Verify the
attachments and matching text before sending. For an information-only request,
[reply in the existing thread](https://developer.apple.com/help/app-review/after-submitting-for-review/review-status)
so the reviewer can continue the same review.

## App Review notes

> 1. Hardline 1.0.1 (7) on iPhone. Launch Hardline, check off a daily task
>    and open Progress to see the grid. See item 3 for the full walkthrough.
>
> 2. Purpose and audience. Hardline helps people following 75 Hard or their
>    own multi-day challenges see what they still need to do each day. A daily
>    checklist, streaks and a history of attempts keep tasks, workouts, reading
>    and progress photos together on the iPhone.
>
> 3. Setup and testing. No account, credentials, sample files or internet
>    connection are required. On first launch, select 75 Hard, choose a
>    difficulty, start Today and keep the default day end. Tap Skip reminders
>    or configure reminders and tap Start Day 1. With an existing challenge,
>    go straight to Today.
>
> In Today, check Follow your diet and enter a sample in Notes for today.
> Open Progress to see the grid. The share preview is protected from screen
> capture. To test it with recording and mirroring off, tap Share progress
> grid, choose a design and tap Share. Cancel the iOS share sheet without
> sending anything. Open Reading to log a book or Photos to add a progress
> photo. In Settings, open Challenges
> and tap Create to define your own tasks. Attempt history shows past
> attempts and their grids. To test the widget, add Hardline to the Home
> Screen and complete a task in Today.
>
> 4. Services and tools. Hardline uses React Native and Expo with local
>    SQLite and file storage. It has no backend, authentication service,
>    advertising, analytics, payment processor or AI service. Optional iOS
>    features include local notifications, Camera, Photos, the file picker,
>    the share sheet, WidgetKit and Siri Shortcuts. In Settings > Apple Health,
>    enable Use Apple Health workouts to import workouts through HealthKit
>    into the local exercise log and check off matching tasks. Access is
>    read-only. You can track tasks manually without granting access.
>
> Notes, photos and custom challenges are private to the device. Users can
> export images or challenge files through iOS, import a challenge file or
> choose to open a reading link or the privacy policy in their browser.
> Hardline has no public posts, messaging or other users to report or block.
>
> 5. Regions. The same features and content are available in every region.
>    The interface supports English and Spanish. Optional iOS features depend
>    on device support and permissions.
>
> 6. Content and regulated services. Hardline is an independent habit
>    tracker. It does not diagnose or treat medical conditions or provide
>    regulated services. It refers to 75 Hard by name to identify the
>    challenge. It does not distribute protected third-party material and is
>    not affiliated with or endorsed by Andy Frisella or 44Seven Media.
>
> 7. In-App Purchase. All features are free. There are no in-app purchases,
>    subscriptions, trials or paid unlocks. Sharing current and past progress
>    grids is included.
