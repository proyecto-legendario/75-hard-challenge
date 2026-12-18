---
plan: 027-ember-share-grids
status: in-progress
---

# 027 — Ember colors for share grids

Use Hardline's Ember palette on Original Classic and the Sketch set. The two
opaque Sketch variants use paper and ink from Ember, with orange pencil marks
for finished or active days. The transparent variants use contrasting ink and
keep their photo outlines. Original Classic follows light or dark appearance
while keeping Ember colors across app presets.

Store the light and dark SVG concepts for Today, Progress, widgets, and the app
icon in [assets/design-concepts](../../assets/design-concepts/). These files
document the proposed design. This plan implements the share-grid colors.

## Design concepts

- Today uses six lines for the built-in 75 Hard tasks and highlights completed
  tasks in Ember orange. Pending tasks appear above completed tasks.
- Progress shows the 75 days as slanted marks, with today's mark tracking
  task completion.
- The small widget shows the day's task count. The medium widget keeps four
  weeks of progress and the reading and workout shortcuts.
- The app icon bends the six lines into a checkmark. The dark icon is the
  proposed primary version.

## Commit checklist

- [x] Apply Ember to Original Classic and Sketch in the preview and capture.
- [x] Archive the eight concept SVGs and update the share screen documentation.
- [ ] Compare light and dark previews with exported PNGs on iPhone, including
      transparent exports with and without a photo.
