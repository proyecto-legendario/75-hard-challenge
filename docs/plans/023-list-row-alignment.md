---
plan: 023-list-row-alignment
status: done
---

# 023 — Grouped-list row alignment

Every `ListGroup` row after the first is indented 16pt (`space.lg`) relative
to the first row. The separator wrapper in `ListGroup`
(`src/components/ListRow.tsx`) carries `marginLeft: theme.space.lg`, which
shifts the whole row, not just the hairline. Visible on the exercise tab:
"Baloncesto" (row 1) sits left of "Carrera" and "Entrenamiento de fuerza".

Fix: render the separator as its own inset hairline `View` above each
unshifted child. Rows align; the separator keeps its iOS-style inset. One
file, all 13 `ListGroup` usages fixed.

## Commit checklist

- [x] Stop `ListGroup` from indenting rows 2+; keep the separator inset.
- [x] `npm run check` passes.
- [x] Verify rows share one left edge on the simulator (exercise tab).
- [x] Confirm no living doc describes list separators; nothing to update.
