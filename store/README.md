# App Store page

App Store product page materials and checks for a signed iPhone release, including
listing text and product-page images in English and Spanish. Plan:
[`031`](../docs/plans/031-app-store-page.md). Setup, privacy label and
review notes: [`docs/app-store.md`](../docs/app-store.md).

| Path                        | Holds                                                                     |
| --------------------------- | ------------------------------------------------------------------------- |
| `listing.md`                | Name, subtitle, keywords, promotional text, description, What's New, URLs |
| `check-listing.mjs`         | Checks `listing.md` against App Store Connect limits                      |
| `check-ipa.py`              | Checks the exported app and widget before a TestFlight upload             |
| `screenshots/slides.html`   | The seven image templates (copy for both locales lives here)              |
| `screenshots/render.mjs`    | Renders the images with headless Chrome and verifies them                 |
| `screenshots/captures/`     | Simulator captures used inside the rendered iPhone                        |
| `screenshots/out/<locale>/` | Upload-ready images, 1320 × 2868 PNG, RGB                                 |

```bash
node store/check-listing.mjs          # character / byte limits
node store/screenshots/render.mjs     # all images (or: render.mjs es 3)
open "store/screenshots/slides.html?lang=en&sheet=1"   # contact sheet
```

## Checking a signed build

On macOS, run `python3 store/check-ipa.py /path/to/Hardline.ipa 7` with the
expected build number. The script verifies both signatures, profiles, IDs,
App Groups, privacy manifests, four App Intents, localized shortcuts, the
widget URL scheme, device packaging and the absence of the former purchase identifier.
It also rejects embedded StoreKit test configurations and XCTest bundles.
Confirm the release flags separately, then compare the export with the
processed build in App Store Connect. See the
[release record](../docs/release-readiness.md) for the remaining checks.

## Uploading

- App Store Connect → the app → iOS version → **iPhone 6.9" Display**: drag
  `out/en-US/01…07` in order for English (U.S.), `out/es-MX/01…07` for
  Spanish (Mexico) and the same `es-MX` files for Spanish (Spain). Smaller
  iPhone sizes are scaled from these; Hardline is iPhone-only, so there is
  no iPad set.
- Paste each field of `listing.md` into the matching locale.

## Refreshing the captures

Captures are real screens of the app so the images stay true to it (Guideline
2.3.3). Retake them whenever a captured screen changes:

1. Boot an **iPhone 16 Pro Max or 17 Pro Max** simulator (1320 × 2868) and
   install a dev build (`npx expo run:ios --device <udid>`).
2. `xcrun simctl status_bar <udid> override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3 --cellularBars 4`
3. In **Settings → Developer tools**, turn off the floating dev tools button
   (dev menu → Tools button) so it stays out of the shots.
4. English: run onboarding (75 Hard → Hard → day ends 1:00 AM; capture
   `strict-light` and `dayend-light`), then **Seed 20 days of demo history**.
   On Today, tick the diet and outdoor workout and add five glasses of water.
   Capture `today-light`, `today-dark` and `progress-dark`
   (`xcrun simctl ui <udid> appearance dark|light`).
5. Add the small and medium Hardline widgets to the first home-screen page
   (top-left, medium above small) and capture `home-light` and `home-dark`.
   `slides.html` crops the widgets at their default positions.
6. Spanish: set the simulator to `es-MX`
   (`xcrun simctl spawn <udid> defaults write -g AppleLanguages -array es-MX es`,
   relaunch), reset data in Developer tools and repeat steps 4–5.
7. Capture `milestone` on a fresh Day 1 with a single task checked. Open
   `hardline://share?kind=milestone&day=1` in the localized app and wait for
   the Share button. Slide 7 uses build 7 on iPhone 17 at 1206 × 2622.
   The template scales this screen to the same frame as the other slides.
8. Save as `captures/<en|es>-<name>.png` (`xcrun simctl io <udid> screenshot`)
   and re-render.

The Today line extensions in slides 1 and 4 continue the in-app header lines
from measured positions (`LINE_CENTERS` in `slides.html`); re-measure if the
Today header changes.
