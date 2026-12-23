# App Store setup and privacy summary

The listing text and product-page images live in [`store/`](../store/README.md)
(plan 031): paste-ready fields for en-US and es-MX/es-ES and seven 6.9"
images per locale rendered from real simulator captures.

## Release evidence

On December 23, 2026, App Store Connect showed app 6849701850 with build 1
(1.0.0) attached to iOS version 1.0 and available to the internal Hardline
Team TestFlight group. The submission remains a draft. The public support
destinations are the English and Spanish homepages at the `#support` anchor.
See [plan 035](plans/035-web-traffic-and-app-store-release.md) for the remaining
device, rights, purchase and storefront checks.

## Apple Developer Program (team ID, cost, publishing)

- **Simulator builds need nothing.** `npx expo run:ios` works without an
  Apple account.
- **Device builds and publishing need a team ID**, which goes in
  `APPLE_TEAM_ID` (`.env.local`). A free Apple ID gives a "personal team"
  whose builds expire after 7 days and that can't use push notifications
  and is limited on App Groups (the widget needs one). In practice
  Hardline needs the **paid program: US$99/year**.
- **Enrolling as an individual** takes an Apple ID with two-factor
  authentication, an identity check and the fee; approval usually takes a
  day or two. **Enrolling as an organization** also needs a D-U-N-S
  number and often takes 1–2 weeks.
- **App Store Small Business Program**: Apple's commission drops from 30% to
  15% if proceeds were under US$1M in the previous calendar year (new
  developers qualify). No D-U-N-S number needed; individuals can join.
  Apply through the form in the developer account; the 15% rate starts
  after approval.
- **If the membership lapses**, the app is removed from the App Store (no
  new downloads, no updates). People who already installed it keep it.
  Renewing lets you put it back up.
- **Publishing steps**: an App Store Connect listing (name, description,
  screenshots, icon, age rating), a privacy policy URL, privacy labels (see
  below), the IAP and the Paid Apps agreement with tax and banking details
  (see below). Archive and upload from Xcode or EAS Build, test with
  TestFlight if you like, then submit. Review usually takes 1–2 days;
  rejections are common the first time but usually easy to fix. HealthKit
  apps get extra scrutiny of how they explain why they need health data.

### Publishing as a team without a company

An organization account requires a registered legal entity with a D-U-N-S
number, so a group of people without a company enrolls as an
**individual**: one person owns the account. Consequences:

- **One person owns everything**: the account, the app, the signing
  certificates and the revenue. If they leave or lose access, the rest of
  the team is stuck. Agree on who it is and keep their account recovery
  solid.
- **The seller name is their legal name** on the App Store listing, not
  "Hardline" or a team name.
- **Money and taxes run through them.** Apple pays one bank account and
  reports income under one person's tax details. Any revenue split is a
  private agreement between the team members; write it down.
- **Limited access for the others.** Teammates can be invited to App Store
  Connect to manage the listing, TestFlight and sales. Individual accounts
  likely can't add members to the developer team itself, so signing and
  certificates stay with the owner: the owner does release builds, or
  signing is shared through something like EAS. Confirm the current rules
  with Apple.
- **Personal liability**: refunds, disputes and the "75 Hard" trademark
  question (`known-limitations.md` #18) sit with that person, not a
  company.
- **Moving to a company later**: if a company is formed, Apple's App
  Transfer can move the app to a new organization account and keep its
  users and reviews. Check Apple's transfer conditions first; an app with
  App Groups and in-app purchases like Hardline may need extra care.
- **The Small Business Program still applies**; it is based on the
  account's proceeds, not on being a company.

Usual path: launch on one person's account with a written agreement
between the team members. If the app makes real money or liability
becomes a concern, form a company (e.g. an LLC) and transfer the app.

## App Privacy ("nutrition label")

Answer **"Data Not Collected"**. Apple defines "collect" as transmitting data
off the device in a way the developer or partners can access. Hardline:

| Data                                                              | Where it lives                                                        | Leaves the device?                               |
| ----------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------ |
| Check-ins, notes, books and reading summaries, attempts, settings | SQLite in the app sandbox                                             | No                                               |
| Progress photos                                                   | Files in the app sandbox, EXIF/GPS stripped                           | Only if the user shares them via the share sheet |
| Apple Health workouts                                             | Read on demand, used to tick tasks; only the resulting tick is stored | No                                               |
| Purchase flag                                                     | iOS Keychain                                                          | No                                               |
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
   - Reference name: Lifetime unlock.
   - Price: **US$9.99 tier** — owner decision 2026-12-17. The config's
     `iap.referencePriceUSD` holds the reference value only; the app
     shows StoreKit's localized price.
   - Payment path: **StoreKit only.** Stripe/MercadoPago/Apple Pay are
     out — 3.1.1 bans non-IAP digital checkout in-app, and D10 bans the
     backend a web checkout would need to unlock the app.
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
  widget extension (`com.legendario.hardline.progresswidget`). Both App Store provisioning profiles must
  include `group.com.legendario.hardline`. Verify App Groups on both signed
  targets before uploading the IPA. Verify HealthKit on the app target.
- **HealthKit** on the app (read only; no clinical records, no background
  delivery).
- **Push Notifications**: only because expo-notifications adds the
  `aps-environment` entitlement; the app uses local notifications only.
- **In-App Purchase** (enabled by default).

EAS Build manages these automatically when `APPLE_TEAM_ID` is set and you
let it sync capabilities.

## Review notes (paste into App Review Information)

> Hardline is fully offline: no account, no server. The app is free
> forever; every feature works without purchase except sharing the
> progress grid to social media, which a one-time non-consumable
> purchase unlocks. Restore Purchases is in Settings and on the paywall.
> Apple Health
> is optional (Settings → Apple Health) and only reads workouts to
> auto-complete workout tasks. The gated share button opens the paywall
> immediately, so the purchase flow is easy to review.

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
