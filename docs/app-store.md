# App Store setup and privacy summary

## App Privacy ("nutrition label")

Answer **"Data Not Collected"**. Apple defines "collect" as transmitting data
off the device in a way the developer or partners can access. Hardline:

| Data                                                              | Where it lives                                                        | Leaves the device?                               |
| ----------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------ |
| Check-ins, notes, books and reading summaries, attempts, settings | SQLite in the app sandbox                                             | No                                               |
| Progress photos                                                   | Files in the app sandbox, EXIF/GPS stripped                           | Only if the user shares them via the share sheet |
| Apple Health workouts                                             | Read on demand, used to tick tasks; only the resulting tick is stored | No                                               |
| Trial start date, purchase flag                                   | iOS Keychain                                                          | No                                               |
| Purchase                                                          | Handled by Apple (StoreKit)                                           | Apple only                                       |

- Tracking: **No**. No analytics, ads, crash reporting or third-party data SDKs.
- `PrivacyInfo.xcprivacy` is generated from `ios.privacyManifests` in
  `app.config.ts` (UserDefaults for the widget App Group, file timestamps,
  disk space, boot time — the required-reason APIs used by Expo modules).
- A **privacy policy URL is still required** by App Store Connect. Host
  [`privacy-policy.md`](./privacy-policy.md) anywhere static (e.g. GitHub
  Pages) and paste the URL.

## In-app purchase (App Store Connect)

1. Agreements, Tax and Banking: accept the Paid Apps agreement.
2. App → Monetization → In-App Purchases → **Non-Consumable**.
   - Product ID: `iap.productId` in `src/config/product.json`
     (default `com.legendario.hardline.lifetime`).
   - Reference name: Lifetime unlock. Price: pick a tier (config holds a
     reference value only; the app shows StoreKit's localized price).
   - Localizations (EN/ES display name + description), review screenshot of
     `/paywall`.
3. Submit the IAP **with** the first app version.
4. Testing: sandbox Apple ID on device (Settings → App Store → Sandbox
   Account), or a StoreKit configuration file in Xcode
   (Product → Scheme → Edit Scheme → Run → Options → StoreKit Configuration)
   with the same product id.

Family Sharing for the non-consumable is optional (Hardline treats any
verified `purchased` transaction for the product id as the unlock).

## Capabilities on the App ID (developer portal / Xcode)

- **App Groups**: `group.com.legendario.hardline` on the app **and** the
  widget extension (`com.legendario.hardline.widget`).
- **HealthKit** on the app (read only; no clinical records, no background
  delivery).
- **Push Notifications**: only because expo-notifications adds the
  `aps-environment` entitlement; the app uses local notifications only.
- **In-App Purchase** (enabled by default).

EAS Build manages these automatically when `APPLE_TEAM_ID` is set and you
let it sync capabilities.

## Review notes (paste into App Review Information)

> Hardline is fully offline: no account, no server. The app is free for 10
> days from first launch (an in-app trial, since non-consumables cannot have
> App Store trials), then a one-time non-consumable purchase unlocks new
> check-ins and challenges. After the trial, all existing data remains
> readable. Restore Purchases is in Settings and on the paywall. Apple Health
> is optional (Settings → Apple Health) and only reads workouts to
> auto-complete workout tasks. To review past the trial quickly, the trial
> length is the `trialDays` value in the build configuration.

## Guideline checklist

- 3.1.1 IAP for digital unlock: yes, StoreKit non-consumable.
- 3.1.2 not a subscription: the paywall says "one-time purchase · not a
  subscription" and shows the StoreKit price.
- Restore purchases: Settings → Restore purchase, and on the paywall.
- 5.1.1 permissions requested in context: notifications (onboarding step 4 /
  reminders), camera (first photo), Health (Settings → Apple Health). Photo
  library uses the system picker (no permission prompt).
- 5.1.3 Health data: not used for advertising, not stored in iCloud, not
  shared.
- 4.2 minimum functionality: fully functional offline app.
- Trademark: "75 Hard" is a trademark of its owner; see
  `known-limitations.md` #18.
