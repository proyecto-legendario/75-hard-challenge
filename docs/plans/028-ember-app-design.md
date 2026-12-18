---
plan: 028-ember-app-design
status: in-progress
---

# 028 — Ember app design

Bring the light and dark [design concepts](../../assets/design-concepts/) into
Hardline. Plan [027](./027-ember-share-grids.md) supplies the Ember share
palette. This plan adds the checkmark icon, the task and day marks, and the
screen and widget layouts.

## Design

- **App icon.** Use the six-line checkmark artwork at full bleed. Use the dark
  artwork as the primary icon and supply the light artwork as the system light
  appearance. Generate production assets from the SVGs and configure them
  through Expo.
- **Today.** Lead with the challenge and attempt, the current day, and the date.
  Render one slanted mark per required task, with six for the built-in 75 Hard
  challenge. Place pending tasks before completed tasks and retain the task
  controls, logs, notes, and status messages. Keep task order within each group
  and leave optional tasks distinguishable.
- **Progress.** Use an adaptive matrix of slanted marks, one per challenge day.
  Keep completed, missed, grace, and upcoming days distinguishable. Give the
  current day its own outline and fill it according to task completion. Include
  completed and remaining days, best streak, insights, and access to attempt
  history. Preserve recent-day details and milestone sharing.
- **Other screens and sheets.** Carry over the Ember hierarchy, paper and ink
  colors, orange accents, and divider treatment through shared components.
  Preserve the preference for the other appearance presets and keep native
  navigation and accessibility behavior.
- **Home Screen widgets.** Give the small widget the day, six task marks for
  75 Hard, and a localized task count. Give the medium widget the day, four
  weeks of slanted progress marks, a short list of pending tasks, and the
  reading and workout shortcuts. Use the system appearance and existing App
  Group data. Keep old summaries readable if the summary gains optional fields.
- **Original share grids.** Apply the slanted day marks to Classic, Recap, and
  both transparent variants. Use Ember paper and ink for Classic, dark paper
  and light ink for Recap, and contrasting ink for transparent backgrounds.
  Keep the same design in the carousel and the captured PNG, including photo
  backgrounds and transparency. Resolve colors independently of the selected
  app preset.

Use real challenge and attempt data across all surfaces. Support English and
Spanish, custom task counts and durations, accessibility text sizes, and
VoiceOver labels for statuses and controls. Use the concept geometry as a
reference while adapting layouts to device and widget widths.

## Implementation order

1. Three independent units can run in parallel after approval. The first owns
   the app screens, shared Ember components, and Original share renderer. The
   second owns WidgetKit and the App Group summary contract. The third owns
   the production icon assets and Expo configuration. Agree on the slanted
   mark geometry and status colors before starting.
2. Integrate all three units and verify the app and the widget built together.
   Run an independent review after the changes and documentation are ready.

## Commit checklist

- [x] Ship the checkmark icon and verify its Home Screen rendering.
- [x] Apply the Ember screen hierarchy and implement Today and Progress marks.
- [x] Apply slanted marks to the Original preview and PNG export.
- [x] Implement the small and medium widget layouts and verify both shortcuts.
      Shipped in `a48ff84`; the shortcut check is not recorded.
- [ ] Compare the light and dark builds to the concepts on an iPhone simulator.
      Verify English and Spanish, VoiceOver labels, large text, built-in and
      custom challenges, and Original PNGs with and without a photo. Run
      `npm run check` and a native simulator build.
- [x] Update the affected living docs in the same commits as the changes they
      describe, including the README, screens, use cases, flows, and limitations.
