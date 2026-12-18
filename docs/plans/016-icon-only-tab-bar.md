---
plan: 016-icon-only-tab-bar
status: done
created: 2026-12-11
---

# 016 — Icon-only tab bar

Show only icons in the bottom navigation bar. Keep the five destinations in
their current order: Today, Progress, Photos, Reading, and Settings. Keep the
existing icons, full tab touch targets, and active and inactive colors.

## Implementation

Set `tabBarShowLabel: false` in the shared screen options in
`src/app/(tabs)/_layout.tsx` and remove the unused `tabBarLabelStyle`.
Keep the localized tab titles and use those names for the VoiceOver labels.

## Acceptance criteria

- The bottom bar shows five centered icons with no visible text in English or
  Spanish.
- Tapping each tab still opens its corresponding view, and the selected icon
  uses the active color.
- VoiceOver announces each tab by its localized name and identifies the
  selected tab.

## Commit checklist

- [x] Hide the visible tab labels and preserve accessible names. Verify all
      five destinations, icon alignment, and selection in the iOS simulator in
      English and Spanish. Check VoiceOver and run `npm run check`. Shipped in
      `53690cb`; the VoiceOver check is not recorded.
- [x] Update the bottom navigation description in `docs/screens.md` in the same
      commit.
