# 031 — Hardline lines on shared progress grids

status: in-progress

## Goal

Give every progress grid a recognizable Hardline silhouette in the preview and exported PNG. Keep the day count, status marks and selected insights visually dominant. Limit the change to grid cards. Preserve free milestone and photo sharing, the Progress screen, purchase checks and modal capture protection.

## Visual direction

Use [the icon](../../assets/design-concepts/icono-oscuro.svg) for geometry and [Today](../../assets/design-concepts/hoy-oscuro.svg) for scale. Six evenly spaced diagonal strokes enter from the left, round a low turn about one third of the way across the card and rise through the opposite edge. Keep the nested arcs concentric and the diagonals at 45 degrees. Extend the paths past the crop so the lines feel continuous across the card. Keep the bend visible even at thumbnail size.

| Family    | Treatment                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Original  | Sweep broad Ember orange strokes across the lower half, with softer ink on light paper and a brighter edge on dark paper.            |
| Abstract  | Bend the existing horizontal footer rules into six fine lines that rise up the right margin. Leave space around the script wordmark. |
| Sketch    | Use rounded pen strokes with subtle, repeatable variation along the curves. Keep the hand-drawn day marks darker and sharper.        |
| Doomed    | Run muted green lines toward the fractured upper-right corner. Let the existing facets interrupt the lines and pick up a mint edge.  |
| Editorial | Turn the top double rule into a shallow sweep of fine warm lines. Keep the serif headline on clean paper.                            |
| Impacto   | Crop thick dark strokes boldly against the coral edges. Keep the central number clear.                                               |
| Nocturno  | Use precise slate lines with one restrained lime accent along the outer arc. Keep the grid frame distinct.                           |

Original, Abstract and Sketch each retain Classic, Recap, white overlay and black overlay. In Recap, move the bend away from the headline. On overlays, use the selected white or black ink at reduced opacity, retaining the family's stroke style. Preserve true alpha between strokes and keep the preview checkerboard out of the PNG. With a photo, render the lines above the image and below the content. The four posters each retain their single layout.

## Implementation after approval

1. Start two builders in parallel. One owns the shared SVG geometry and geometry tests. The other owns the typed family treatments in the theme and tests for all 16 combinations. Agree on card dimensions, anchor, stroke weight, spacing, ink and opacity as inputs.
2. Once both are ready, one builder integrates the artwork in the captured grid branch of `src/components/ShareCard.tsx`, coordinating `SharePosterArt` and `AbstractShareFooter` to avoid duplicate decoration. Use the measured card size, uniform scaling and clipping. Keep artwork outside layout measurement, touch handling and the accessibility tree. Fade or mask strokes around text and cells, especially hollow and partially filled days. Preserve grid fit, footer height and export readiness.
3. Run independent review and visual verification in parallel after integration. Compare unlocked PNGs with live previews while leaving capture protection enabled.

## Commit checklist

- [x] Implement and test the six curves and family treatments. Check consistent spacing, finite coordinates and repeatable Sketch paths on short and tall cards.
- [x] Integrate all 16 variants. Preserve current controls, status meanings, entitlement checks and free cards. Run `npm run check`.
- [ ] Inspect every variant at full size and as a thumbnail. Check light and dark appearances, English and Spanish, long titles, narrow screens, 75-day and custom grids, and minimum and maximum insights. Confirm all day states remain distinguishable.
- [ ] Compare preview and exported PNG framing for each family. Test both overlay inks over light and dark backgrounds, with and without a photo. Verify transparency, photo loading, and switching designs without stale artwork.
- [x] Update affected living docs in the same commit, including `docs/screens.md` and any changed sharing flows or known limitations.
