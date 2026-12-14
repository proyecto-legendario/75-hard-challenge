---
plan: 021-grid-share-sets
status: in-progress
---

# 021 — Progress grid share sets and customizable sheets

Keep **Original** as the opening set, with **Abstract** and **Sketch** as
full-sheet alternatives. All three sets offer Classic, Black/Recap, Transparent White, and Transparent Black.
Swipe vertically or use the labeled buttons to choose a set. Swipe horizontally
to choose a variant. Keep the selected variant when switching sets and keep
content selections across all twelve combinations.

The current branch has the set picker, capture routing, and a prototype footer
mark. Replace the prototype with the art direction below.

## Abstract sheet design

- Carry the experimental modernist style through the entire portrait sheet.
  Use an asymmetrical layout, generous open space near the top, a prominent
  completed-day count, and a compact series of horizontal rules in the footer.
  Extend the rules from the left edge of the sheet to the right edge. Run them
  continuously through the small, right-aligned cursive Hardline lettering,
  without a gap around the word. Use the variant's ink color and keep the
  footer clear of the grid and metrics.
- Give every text role a coordinated treatment, including the challenge name,
  completion count, goal, milestone, and metric labels and values.
  Use Bricolage Grotesque for the full sheet. Set the day count and metric
  values in a heavy weight and supporting text in a readable medium weight.
  Bundle licensed font files and their license locally, verify English and
  Spanish glyph coverage, and wait for the fonts before enabling Abstract
  export. Keep experimental glyphs decorative so all actual data stays
  readable.
- Use warm off-white `#FAF9F2` on near-black `#080808` for Black/Recap.
  For Classic, use the same pair with dark ink in light appearance and light
  ink in dark appearance. Use the assigned light or dark ink for each
  Transparent variant, with real alpha when there is no photo. Over a photo,
  use a thin solid opposite-ink outline on text where needed. Keep the art
  flat and monochrome with crisp edges and no gradients, shadows, textures,
  or 3D effects. Where the heatmap uses color to indicate status, distinguish
  those states in Abstract with solid fills, outlines, or internal marks so
  the grid stays interpretable in either ink color.
- Keep the preview and PNG portrait. Apply the existing rounded sheet
  silhouette to solid variants. Preserve the Original set's visual treatment
  while applying the shared content rules below.

## Sketch sheet design

- Use locally bundled Patrick Hand for the full sheet, with a large handwritten
  completed-day count and readable English and Spanish labels. Give Classic
  a sky-blue paper color with dark ink in light appearance, and use an
  inverted blue palette in dark appearance and Recap. Preserve the transparent
  variants and optional photos. Wait for the font before exporting.
- Draw uneven square outlines and diagonal pencil strokes with deterministic
  variation between days. Use full hatching for complete, partial hatching
  for partial, a cross for missed, a dot for today, and an empty outline for
  upcoming. Keep the same drawings in the preview and PNG.
- Keep the existing portrait layout, shared customization controls, and
  progress-grid unlock. Verify that changing sets preserves the active
  variant in both directions across all three sets.

## Content controls and data

- Remove the **Best streak** label and value from all grid share sheets. Keep
  the challenge name, completed-day count and goal, and full progress grid as
  core content. Keep the existing halfway and completion headlines when they
  apply. The Progress screen, archived attempt detail, and milestone cards
  retain their existing streak information.
- Add a localized **Customize sheet** section below the preview, outside the
  capture. Provide independent switches for **Average water**, **Top reads**,
  **Total pages**, and **Workout minutes**. Show switches only when data exists
  for the selected attempt. Show water, top reads, and pages by default when
  available. Start workout minutes off. Keep selections while changing set,
  variant, or photo and reset them for a new composer session.
- Keep the existing attempt insights calculation. Model total pages as an
  independent field so it can appear with Top reads switched off or with no
  ranked reading categories. Render no row, placeholder, or reserved space
  for a metric that is deselected or unavailable.
- When Workout minutes is on, show one selectable row per activity with
  logged minutes, all selected by default. Sum manual and imported workouts
  per activity within the existing attempt evaluation window. Exclude deleted
  entries and dates beyond an archived attempt's end. Use the existing
  activity labels and icons, sort by total minutes descending with the
  existing activity order for ties, and format values in the current locale.
  Include every selected activity with a positive total, even beyond the
  top three. On the sheet, show each activity icon and its duration side by side. Keep
  the activity name in the chooser and VoiceOver label.
  Keep the top-three behavior on Progress and archived attempt detail.
- Build one filtered content model for the preview and PNG. Reflow selected
  metrics directly below the grid in this order: average water and total
  pages, top reads, then workout minutes. Use compact rows with two columns
  where values fit and wrap long labels. When all optional content is hidden,
  let the grid and negative space carry the composition. Keep the current
  portrait dimensions as the baseline. If selected data does not fit, grow
  the portrait height and share the measured height across the pager, preview,
  and capture. Preserve every day cell and selected metric without clipping.

## Capture and verification

- Keep capture refs and photo readiness scoped to the selected set and variant.
  Recalculate capture readiness when content selections or layout change.
  Export the visible sheet only after its content, fonts, and optional photo
  are ready. Keep both pagers, the customization controls, and the preview
  checkerboard outside the PNG. Keep the existing grid-share unlock.
- On iPhone 18 Pro, verify vertical and horizontal paging, set and switch
  accessibility in VoiceOver, and preview-to-PNG parity for all eight
  combinations. Check Transparent exports with and without photos and
  inspect alpha in both ink variants. Check Abstract typography and
  monochrome states, plus Sketch handwriting and pencil states in both languages.
- Check default, all-off, and all-on selections, pages without top reads,
  subsets of workout activities, and an attempt with no optional data. Check
  active and archived attempt totals with manual and imported workouts.
  Stress-test maximum supported grid length, long challenge and genre names,
  and every selected workout activity. Verify that hidden data frees space
  and that no selected content clips or disappears.
- Verify that neither set exports a best-streak row and that milestone and
  photo cards retain their existing behavior. Run `npm run check`.

## Commit checklist

- [x] Add set selection and capture routing for the selected set and variant.
- [x] Replace the prototype footer mark with the full-sheet Abstract design.
- [x] Remove the grid-share streak row and add per-sheet content selection,
      independent reading metrics, and selectable workout totals.
- [x] Add Sketch typography, blue palettes, and a hand-drawn progress grid.
- [ ] Verify responsive layout, accessibility, and all PNG variants on
      iPhone 18 Pro. Run `npm run check`.
- [x] Update affected living docs alongside the completed behavior.
