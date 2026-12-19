# 031 — Sketch color cards

status: in-progress

## Revised scope

The owner replaced the three line posters from `de91f75` with three additional color cards inside Sketch. Restore the seven original tabs and their artwork. Keep Classic and Recap first, then offer the following cards before Transparent White and Transparent Black.

| Card      | Paper      | Handwriting  | Pencil marks |
| --------- | ---------- | ------------ | ------------ |
| Blueberry | Deep blue  | Vanilla      | Peach        |
| Guava     | Guava pink | Burgundy     | Dark teal    |
| Mint      | Pale mint  | Forest green | Violet       |

Use the same hand lettering, day shapes and optional insights as the existing Sketch cards. Keep paper colors fixed across appearances. Use each family's design list for paging, VoiceOver, measurement and PNG capture. Carry the selected design across tabs when available and fall back to Classic otherwise.

## Commit checklist

- [x] Restore the original tabs and add three opaque Sketch palettes with contrast tests.
- [x] Connect the carousel, bilingual accessibility names and export references to the available designs.
- [x] Run `npm run check` and verify Sketch navigation on the simulator.
- [ ] Compare the three PNG exports with their previews and check transparent photo sharing on iPhone.
- [x] Update affected living docs in the same commit.
