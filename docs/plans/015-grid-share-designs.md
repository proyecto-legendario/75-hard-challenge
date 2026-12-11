---
plan: 015-grid-share-designs
status: in-progress
created: 2026-12-10
---

# 015 — Progress grid share designs

Add three portrait designs to the progress-grid share preview for the selected
attempt. Classic is selected initially. The lifetime unlock from plan 014
covers every design. The same attempt insights are visible in Progress without
an unlock.

| Design  | Layout                                                                                                                                                                                                                |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Classic | Full progress grid on a solid background, with completed days, current streak, and a compact insights footer.                                                                                                         |
| Recap   | Completed days as the headline, best streak, a compact grid, and the insights footer. Show a halfway message once credited days reach half the duration, and a completion headline only when the attempt is complete. |
| Overlay | A transparent portrait PNG for layering over a photo, inspired by Strava's sharing format. Use original Hardline typography, a compact grid, and the same insights in a small block with open space around it.        |

Make the completed-day count the largest number on each card and place it
next to the goal for context. Follow it with the grid as visual evidence
of the work, then close with the streak, hydration, and reading highlights.
Recap adds a milestone line at halfway or completion using actual attempt
data. Keep the headline, grid, and insights close together. Size the grid
area to its rows within the portrait layout so it does not introduce a
large gap above or below the cells. Use bold values for streak, water
average, reading categories, and page count. Keep their labels smaller and
muted, with enough contrast over photos. Classic gives the grid more room.
Recap and Overlay use compact cells while preserving all days. Check both
languages, including long challenge names and genres.

Overlay exports with real alpha around the content. The transparent preview
uses a checkerboard that stays outside the capture. Offer an optional local
photo in the preview and export the combined image when a photo is selected.
Keep the photo and its crop local to the share composer. Use a subtle text
outline or shadow for legibility on light, dark, and busy photos. Keep the
design picker, preview controls, and purchase controls outside the capture.

## Attempt insights

Show the same available metrics across all three designs and in an **Attempt
insights** section below the Progress grid. Use the selected attempt and its
engine-defined evaluation window for both surfaces. Show the analytics on the
archived attempt detail as well, using that attempt's own data.

| Metric                       | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Top reading categories       | Reuse the reading log's top-three ranking by number of logged book entries per genre, with case and whitespace normalization and alphabetical tie-breaking. Show genre names on the cards and names with entry counts in Progress.                                                                                                                                                                                                                   |
| Average water per logged day | Sum recorded hydration volume by day and divide by the number of days with a water entry. Include partial days and explicit zero entries, and exclude days without an entry. Show the logged-day count in Progress. Convert the built-in Hard steps from 16 US fl oz and the Medium and Soft steps from 0.5 L. Format the result for the selected language. For custom attempts, use water tasks only when their identity and volume unit are known. |
| Total pages logged           | Sum the page counts on reading log entries within the window. Omit the metric when no entry has a page count.                                                                                                                                                                                                                                                                                                                                        |

Use “Top reads” and “Total pages” in English and “Top lecturas” and “Total paginas” in Spanish on Progress and the share cards. Use active records only and omit unavailable metrics from the exported card.
Progress explains missing hydration or reading data with a short localized empty
state. Keep the grid and streak metrics available even when the insights are
empty. Use a single shared calculation for Progress and the share composer so
edits to reading or water logs produce the same figures on both surfaces.

## Screen layouts

Examples are schematic. Values use bold type in the card. The dotted region represents transparent output.

```text
PROGRESS                   CLASSIC / RECAP           OVERLAY PNG
Challenge · 32 of 75       Challenge                 . . . . . . . . . .
[Full progress grid]       32  of 75 days completed  .  open photo     .
                           [Full or compact grid]    .  area           .
Attempt insights           Best streak  Average water.                 .
Water avg. 3.1 L/day       12           3.1 L/day    .  32 of 75 days  .
24 days with water logs    Top reads                 .  [Compact grid] .
Top reads                  History · Science         .  12 · 3.1 L/day .
History        8 entries   · Biography               .  Top reads      .
Science        5 entries   Total pages               .  History · ...  .
Biography      3 entries   240                       .  Total pages    .
Total pages: 240                                     .  240            .
                                                     . . . . . . . . . .
```

## Share flow

```mermaid
flowchart LR
    A["Selected attempt"] --> I["Shared attempt insights"]
    I --> P["Progress or archived attempt detail"]
    P --> S["Share grid preview"]
    I --> S
    S --> D{"Choose design"}
    D -->|Classic or Recap| R["Solid preview"]
    D -->|Overlay| O{"Add a photo?"}
    O -->|Skip| T["Transparent preview"]
    O -->|Choose local photo| F["Photo with overlay preview"]
    R --> G{"Grid sharing unlocked?"}
    T --> G
    F --> G
    G -->|Yes| E["Export portrait PNG"]
    G -->|No| U["Existing lifetime unlock"]
    U -->|Unlocked| E
    U -->|Cancelled| D
    E --> H["iOS share sheet"]
```

## Test grid sharing on the iOS simulator

1. Boot an iOS simulator and launch Hardline with the development mock store.
   If the native development build is missing or needs rebuilding, run:

   ```bash
   EXPO_PUBLIC_MOCK_STORE=1 npx expo run:ios
   ```

   If the development build is already installed, stop the existing Metro
   server and start it with the mock enabled:

   ```bash
   EXPO_PUBLIC_MOCK_STORE=1 npm start -- --ios
   ```

2. Start a challenge if needed, then open **Progress → Unlock grid sharing**.
   Tap the unlock button showing **$14.99 (dev)** to simulate the lifetime
   purchase. This requires no Apple ID and makes no charge. Tap **Done** on
   the confirmation screen if it appears. The mock flag enables the store
   and tapping the button records the purchase in the simulator Keychain.
3. Open **Progress → Share progress grid**. In the plan 015 preview, select
   each design and tap **Share**, then verify that the iOS share sheet opens
   and the exported PNG matches the preview. For Overlay, test once with a
   transparent background and once with a local photo. Save the PNG to Files
   and check the transparent version over a light and a dark image.
4. Relaunch the development build and share again to verify that the saved
   unlock survives an app restart. If the simulator already shows **Share
   progress grid**, use it directly. To verify the locked flow again, use a
   separate simulator whose Keychain has no saved Hardline purchase.

## Commit checklist

- [x] Build and verify a shared attempt insights calculation and show its
      results on Progress and archived attempt detail. Cover attempts with missing,
      partial, and deleted logs, genre ties, hydration unit conversion, and logs
      outside the evaluated day window.
- [ ] Build the three portrait layouts, including the transparent Overlay and
      optional local photo composition. Check phone-size legibility on long and
      custom attempts.
- [x] Add an accessible bilingual picker with Classic selected initially.
      Preserve the selected design, attempt, and optional photo through the share
      and purchase flows.
- [ ] Export the selected design as a portrait PNG through the existing iOS
      share sheet. Verify actual PNG alpha by compositing the exported Overlay over
      light and dark photos. Check the combined photo export and both grid unlock
      states. Verify active and archived attempts in both languages, including
      halfway and completed Recap states. Run `npm run check`.
- [x] Update the affected living docs in the same commit as implementation.
