# 031 — Three Hardline progress posters

status: in-progress

## Revised scope

The owner revised the first implementation in `10d818d` after trying it in the simulator. Restore all 16 existing variants to their appearance before that commit, including the ruled Abstract footer, Editorial double rule, Doomed facets, transparent overlays and photo backgrounds.

Add three individual poster tabs after Original. Each interprets the six lines of the Hardline icon in a different part of the card.

| English | Spanish | Composition                                                                      |
| ------- | ------- | -------------------------------------------------------------------------------- |
| Track   | Pista   | Extend the icon's orange bend into six running lanes below the metrics on black. |
| Echo    | Eco     | Put six turquoise arcs beside the day count on cobalt, like a sonar return.      |
| Fold    | Pliegue | Bend six purple rules into two folds between the count and grid on lemon yellow. |

Use the existing poster rendering, bilingual tabs, measurement and PNG export. Reserve space for the artwork as optional metrics change. Keep the artwork out of VoiceOver and preserve capture protection and the grid purchase gate.

## Commit checklist

- [x] Restore the seven existing families and remove the shared artwork layer.
- [x] Add the three single-layout posters, localized tabs and contrast tests.
- [x] Run `npm run check` and verify the simulator can select each poster.
- [ ] Inspect exported PNGs against previews with short and long challenges, both languages and varying metric selections. Check the restored transparent and photo variants.
- [x] Update affected living docs in the same commit.
