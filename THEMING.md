# Theming Hardline

Everything visual comes from one place: `src/theme/`. Screens use only
components from `src/components/` and tokens from `useTheme()`; there are no
raw colors or font sizes in `src/app/` (a grep for `#hex`, `rgba(` or
`fontSize` there returns nothing). Change tokens, and the app, heatmap,
share cards and widgets all follow.

```
src/theme/
  tokens.ts         token types + spacing, motion and fixed sizes
  presets.ts        color palettes (light + dark) per preset, radii, type voice
  ThemeProvider.tsx resolves preset × light/dark → Theme; useTheme()
  contrast.ts       WCAG contrast helpers (used by the contrast test)
```

## Change the look in five minutes

**Recolor the default theme.** Open `src/theme/presets.ts`, find `ember`,
edit `light` and `dark`. Each palette has the same semantic keys:

| Token                                                                    | Used for                              |
| ------------------------------------------------------------------------ | ------------------------------------- |
| `background`, `surface`, `surfaceRaised`                                 | page, cards, inputs/pressed           |
| `border`, `borderStrong`                                                 | hairlines, outlined buttons           |
| `text`, `textMuted`, `textSubtle`                                        | three text emphasis levels            |
| `accent`, `onAccent`, `accentMuted`                                      | primary actions, checked tasks, chips |
| `success`/`onSuccess`, `danger`/`onDanger`/`dangerMuted`, `warning`      | states                                |
| `heatComplete`, `heatPartial`, `heatMissed`, `heatUpcoming`, `heatToday` | heatmap, share cards, widgets         |
| `ringTrack`, `overlay`                                                   | progress ring track, scrims           |

Then run `npm test`: `src/theme/__tests__/contrast.test.ts` checks every
text/background pair (4.5:1) and glyph pair (3:1) in every preset and mode,
so an unreadable palette fails CI.

**Change corner style.** `radii` per preset (`sm`, `md`, `lg`, `pill`).
`hardline` uses square corners; `calm` uses soft ones.

**Change type.** `typography()` in `presets.ts` defines the nine variants
(`display`, `title`, `heading`, `body`, `bodyStrong`, `callout`, `caption`,
`label`, `numeric`). `headingWeight` and `labelUppercase` give each preset
its voice. Fonts are the iOS system font (SF Pro), so nothing is downloaded;
to use a custom font, load it with `expo-font` and add `fontFamily` here.

**Change spacing, sizes, motion.** `spacing`, `sizes` (hit targets, ring and
heatmap cell sizes, share-card size) and `motion` durations in `tokens.ts`.

## Add a preset

1. Copy an entry in `presets.ts` (e.g. `calm`) and give it a new id.
2. Add the id to `THEME_PRESET_IDS` and to `THEME_PRESETS`.
3. Add `appearance.preset.<id>` and `appearance.presetBody.<id>` to
   `src/i18n/en.ts` and `es.ts` (TypeScript will tell you if one is missing).
4. `npm test` to check contrast.

It then appears in Settings → Appearance automatically.

## The three built-in presets

| Preset                   | Character                                                                                                            |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `ember` (default)        | Warm paper and ink, signal-orange accent, rounded                                                                    |
| `hardline` ("Hard mode") | Pure black/white, hazard yellow (dark) or black (light) accent, square corners, 900-weight headings, red missed days |
| `calm`                   | Slate and teal, softer corners, sentence-case labels                                                                 |

## Where the theme reaches

- **Components** read `useTheme()`; see `src/components/`.
- **Heatmap** maps day states to `heat*` tokens (`HEAT_COLOR` in
  `HeatmapGrid.tsx`). Shapes back up color: partial cells are half-filled,
  missed cells carry a dot, today is outlined.
- **Share cards** (`ShareCard.tsx`) render with the active theme, so shared
  images match the app.
- **Widgets** get both the light and dark palette of the active preset in
  the App Group summary (`widgetPalette()` in
  `src/services/widgetSummary.ts`); the SwiftUI widget picks one per the
  system appearance. Before the app has run once, the widget uses Ember
  fallbacks in `targets/widget/Summary.swift` and the colorsets in
  `targets/widget/expo-target.config.js`.
- **Splash screen and app icon** are configured in `app.config.ts`
  (`expo-splash-screen` plugin) and `assets/`.

## Rules that keep it easy to change

- No hex values, `rgba()` or numeric font sizes outside `src/theme/`.
- New UI goes into `src/components/` first, then screens compose it.
- Color is never the only signal (heatmap shapes, check marks, labels).
- Text scales with Dynamic Type; display sizes cap their multiplier
  (`maxFontSizeMultiplier` in `Text.tsx`) so layouts hold.
