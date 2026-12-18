# Known limitations

Living doc. What does not work, is not verified, or was assumed. Nothing in
v1 is silently skipped: if it is not here, it was built and tested as
described in the README.

## Not verified in this environment

1. **Simulator only so far.** The Debug build (app plus `HardlineWidget`
   extension) compiles with Xcode 26.6 and the iOS 26 SDK (Expo SDK 58
   needs Xcode 26 / Swift 6.2), installs and launches on an iPhone 17 Pro
   simulator (iOS 26.5) with the mock store, and shows onboarding. Flows
   past onboarding were not walked through, and no signed device or
   Release build has been made (needs `APPLE_TEAM_ID`).
2. **StoreKit purchase flow untested against a real product.** Needs the
   product in App Store Connect (or a StoreKit configuration file) and a
   sandbox account. `EXPO_PUBLIC_MOCK_STORE=1` exercises the UI in dev.
3. **HealthKit, notifications, widgets, camera, share sheet** are only
   verifiable on a device or simulator; the pure logic behind each (workout
   matching, reminder planning, widget summary) is unit tested.
4. **Screens have no automated UI tests.** Engine, entitlement, schema,
   repositories (real SQL via `node:sqlite`), reminder planner, Health
   matcher, widget summary, share-grid sizing and theme contrast are covered (237 tests).

## Product trade-offs (accepted for v1)

5. **Crossing the date line eastward skips a calendar day**, which Hard mode
   judges as missed. The restart screen offers "log that day" (backfill) as
   the escape hatch. Westward travel repeats a day harmlessly. → Store the
   timezone with each log and treat skipped days as travel days.
6. **Changing the day end moves "today" immediately.** Check-ins already
   logged keep their day; if the new setting puts "now" on the previous
   day, logs for the later day wait until it comes back around.
7. **Removed by plan 013.** The trial no longer exists (D14): the app is
   free forever and only the grid share is paid, so no expiry can end
   a streak. Kept as a placeholder to keep numbering stable.
8. **Purchases are trusted on device.** StoreKit 2 verifies transactions
   locally; there is no server receipt validation (no backend by design). A
   refunded purchase is not revoked automatically (the cached Keychain flag
   is never cleared offline, to avoid locking out legitimate users).
9. **Keychain persistence across reinstall is iOS behaviour, not a
   guarantee.** Apple has kept Keychain items after app deletion for years
   but does not document it as permanent. A user who resets their device
   loses the purchase record; Restore Purchases recovers it.
10. **Reminders are scheduled 7 days ahead** (iOS allows 64 pending). If the
    app is not opened for a week, reminders stop until the next launch.
11. **Widgets refresh when the app writes a new summary** and at the day
    end. If the app is not opened, the widget shows a fresh day but cannot
    know whether yesterday counted. No background refresh in v1.
    Medium shows up to three pending required tasks and four weeks of the
    current challenge. Open Today for the full checklist.
12. **Timers only count when stopped.** A running timer shows live time but
    is credited to its day when stopped; it is attributed to the day it was
    started on.
13. **Apple Health sync looks back three logical days** and only adds
    completions; deleting a workout in Health does not untick a task.
14. **Custom challenges have a single rule set.** The editor edits one
    difficulty; built-in templates carry three. Duplicating a built-in keeps
    only its default difficulty.
15. **Opening `.challenge.json` files from Files/AirDrop directly is not
    registered** (no document type declared). Import goes through the
    in-app document picker.
16. **iPhone only, portrait.** No iPad layout (`supportsTablet: false`).
17. **The widget needs iOS 17+**; the app itself runs on iOS 16.4+.

## Assumptions made

18. **App name "Hardline" and bundle id `com.legendario.hardline`** are
    placeholders in `src/config/product.json`. "75 Hard" is a trademark of
    its creator; App Review may object to it in the app name or metadata.
    The app name avoids it; the built-in template is named after the
    program it implements. Rename the template if counsel advises.
19. **Reference price $14.99** (config only; the UI always shows the
    StoreKit price).
20. **Difficulty presets**: Medium = 3 forgiven misses, then a 7-day
    rollback; Soft = 80 % of tasks counts the day, never resets. 75 Medium
    and 75 Soft task lists are common community variants, not an official
    program.
21. **Water is a counter of 8 × 16 oz (one US gallon); 75 Medium/Soft use
    6 × 0.5 L.** Units are labels, not conversions.
22. **Day end range is 21:00–06:00**, in hourly steps in Settings and four
    choices in onboarding.
23. **Default language follows the device** (Spanish if the device is
    Spanish, English otherwise); switchable in Appearance.
24. **`aps-environment` entitlement** is added by expo-notifications even
    though only local notifications are used; the App ID needs the Push
    Notifications capability enabled for signing, or remove it with a
    config plugin.
25. **Language names in Appearance are endonyms** (`English`, `Español`),
    hard-coded in `src/app/settings/appearance.tsx` rather than through
    `src/i18n` (D06). Accepted: language self-names are conventionally
    shown untranslated, and translating "Español" would mislabel the
    language. The rest of the row (label, captions) is localized.
26. **Attempts started before the reading log keep their snapshot.** Existing
    `attempts.definition` rows are never rewritten, so they do not carry
    `logMaterial: true` on their reading task.
27. **Genre is free text.** Normalization folds case and spacing, and chips
    suggest existing labels, but spelling variants can still split the
    top-genres ranking.
28. **Reading-log pages and manual stepping share one counter.** A
    submitted entry's pages add to the task's counter, edits apply the
    difference and removal subtracts, but manual `+`/`−` still works on
    the same number — removing an entry never erases manual progress,
    and manual `−` can take the counter below the logged sum. The
    adjustment applies only to `counter` tasks; on other task types the
    material stays metadata. The material write and the counter write
    are separate repository calls (the same pattern as photos); if the
    second fails the entry survives with a stale counter until the next
    edit.

## Backup and restore

Offloading Hardline (Settings → General → iPhone Storage → Offload App, or
the automatic **Offload Unused Apps**) keeps all data, and Quick Start or a
device backup restore moves it to a new iPhone. **Deleting** the app deletes
everything except the purchase; only a backup file the user saved can bring
the data back. Recommend offloading over deleting.

The backup ZIP is not encrypted and holds personal data and photos; it goes
only where the user sends it. The whole archive is read into memory, so
restore refuses files over 512 MB. iOS does not report whether the share
sheet actually saved the file, so closing the sheet counts as a backup for
the last-backup date and the reminder. The share sheet keeps a temporary copy
in the app's own cache until iOS clears it. Restore replaces all data (no
merge) and turns Apple Health off until the user re-enables it. The monthly
reminder rolls forward in 30-day steps from the last backup, or from the
first attempt's start before any backup, and is only planned while at least
one attempt exists.

## Exercise log

Apple Health reports read authorization indirectly. An empty import can mean
there are no readable workout samples. Exercise uses the workout start to assign
a logical day, including workouts that span a boundary. Manual entries and
Apple Health imports remain distinct even when they describe the same workout.
Hiding an import suppresses it in the local log and leaves Apple Health intact.
Manual entries are capped per logical day at 50 activities and 18 hours in
total, counting imports already on that day. Apple Health imports are not
capped, so an imported day can exceed the limit and then refuses further manual
entries.
Entries added from a workout task's drawer are linked to that task
(`task_id`). Each Health sync links the attempt's Apple Health imports in the
synced range (today and the two days before) to the task that workout
completed, using the same match that checks the task off, and unlinks the
rest; extra or too-short workouts show only in the Exercise tab. A manual
check or uncheck does not change these links. Entries from `/exercise/add`
(widget, Shortcuts, Exercise tab) are linked through its Task field, which
appears only on days of the current attempt; on other days, or with No task,
they show only in the Exercise tab. Manual entries carry no indoor/outdoor
flag, so the Task default guesses from the activity type. Linking a manual
entry never checks the task off. Only tasks bound to Apple Health workouts
count as workout tasks; a custom exercise task without that binding has no
drawer.

### Daily check-in prototype

The guided action handles one checkbox or counter per request, using the
counter's configured unit. Spoken multi-field input, hands-free saving and
other daily field types are pending device validation or implementation.

### Progress and entry form shortcuts

**Check Progress** uses the last valid widget summary published by Hardline.
When the summary is missing or the logical day has ended, open Hardline to
refresh it before running the shortcut again. **Log Reading** requires an
active editable day with a task that supports reading logs. Both entry
shortcuts save through their in-app forms.

The iOS simulator verifies the three new actions in Shortcuts. Spoken Siri,
Spotlight presentation, and device unlock behavior remain to be verified on
an iPhone.
