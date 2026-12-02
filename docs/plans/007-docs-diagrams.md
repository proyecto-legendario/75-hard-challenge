---
plan: 007-docs-diagrams
status: in-progress
created: 2026-12-01
scope: Documentation only — no src/, e2e/ or native changes. Add GitHub-renderable Mermaid diagrams to the living docs (screen navigation graph, use-case coverage map, flow diagrams), and optionally build a local floorplan code map as a complement.
---

# Plan 007 — diagrams for the living docs

## Goal

The living docs (`docs/screens.md`, `docs/user-flows.md`,
`docs/use-cases.md`) are text-only. The relations they describe —
which screen navigates where, which use case a screen serves, which
screens a flow walks — are exactly what a diagram shows faster than
prose. Plan 006 verified every claim against the code; this plan turns
the verified facts into pictures that live in the docs themselves.

Two mechanisms, one primary:

1. **Mermaid in markdown (primary).** GitHub renders Mermaid natively.
   A diagram sits next to the prose it summarizes, is reviewed in the
   same diff, and the existing "living docs stay current" rule
   (AGENTS.md, enforced since plan 006) keeps it honest with zero new
   process.
2. **Floorplan code map (optional, complementary).**
   `floorplan/` is an interactive, self-contained HTML map of the
   codebase (nodes = subsystems/files/routes, edges = imports; Expo
   routes are auto-detected, with a Screens view showing what sits
   behind each route). It is a superb orientation artifact — but it
   maps **code**, not doc concepts, it **stays out of git** (its own
   `.gitignore`), and it cannot be embedded in markdown. It therefore
   cannot be the diagram mechanism inside the docs; it can only
   complement them locally.

Audience unchanged: a new contributor (human or agent) reads
README + the four living docs and understands the product without
opening `src/`. Diagrams make that read faster.

Scope guard: documentation only. No app code, no migrations, no
changes to the app's behavior.

## Owner decisions

1. **Mermaid as the in-doc format** (recommended). It renders on
   GitHub, diffs as text, and needs no tooling beyond markdown. The
   alternative — embedding images — creates binary churn and goes
   stale silently; rejected by default.
2. **Floorplan map: build it or not?** Recommended: yes, but
   understand what it is — a local, uncommitted, interactive code map
   (`floorplan/` at repo root, opened in a browser, kept out of git).
   It orients a newcomer on the _code_; the Mermaid diagrams orient
   them on the _product_. If you only want the docs diagrams, say so
   and item 6 is dropped.
3. **Diagram depth.** Recommended: three kinds, no more —
   (a) one navigation graph in `docs/screens.md` (every route, its
   Out-edges, grouped by area, gates marked); (b) one use-case
   coverage map in `docs/use-cases.md` (UC → screens, from the
   "Serves UC-nn" lines); (c) per-flow diagrams in
   `docs/user-flows.md` only where a picture beats the prose — not
   mechanically one per flow.
4. **The routes are the truth.** Every edge in every diagram is taken
   from the route files' `router.push`/`navigate` calls and the
   verified docs — never from memory. A locator pass confirms the
   navigation edges before the diagrams are drawn.

## Commit checklist

Items describe logical work units; commits require a separate user request.

1. [x] Locator pass (read-only): extract the actual navigation edges
       from every route in `src/app/` (Out: `router.push` / `navigate`
       targets, including modal opens and gated redirects), and the
       screen → UC mapping, as the data for the diagrams. Output: a
       plain list per route; discrepancies with `docs/screens.md`
       reported, not silently drawn.
2. [x] `docs/screens.md`: add a Mermaid navigation graph near the top
       (after Conventions) — every route as a node, grouped in
       subgraphs (shell/onboarding, tabs, day and attempt, challenges,
       photos and sharing, purchase and settings), navigation edges
       from item 1, paywall edges labeled with their gate. Add one
       convention line: the graph is part of the doc; a route change
       updates it in the same commit.
3. [x] `docs/use-cases.md`: add one Mermaid diagram mapping UC-1 –
       UC-23 to the screens that serve them (from item 1's data).
4. [x] `docs/user-flows.md`: add Mermaid diagrams to the flows where
       navigation is non-trivial (expected: start attempt, missed day /
       restart, backfill, paywall gating) — screen-to-screen steps, not
       a restatement of the prose. Flows that are already clear in two
       lines of text get no diagram.
5. [x] `README.md`: documentation layout table notes that the living
       docs carry Mermaid diagrams (one clause, no new section).
6. [x] Floorplan (only if the owner keeps it): build the local code map
       — scan, architecture.json (3–9 subsystems matching the README
       architecture section, external nodes for StoreKit, HealthKit,
       SQLite, the App Group widget summary, Keychain), 1–3 flows
       (daily check-in, trial gate, widget summary), a tour, and
       descriptions. Uncommitted; opened locally; noted once in
       `docs/known-limitations.md`? No — it is not a limitation.
       Noted nowhere in the tracked docs except this plan: it is a
       local artifact.
7. [x] `npm run check` passes (docs-only change; confirms nothing else
       broke).
8. [x] Living docs refresh: items 2–5 are the refresh; this item
       confirms nothing else in `docs/use-cases.md`,
       `docs/user-flows.md`, `docs/screens.md`,
       `docs/known-limitations.md`, `README.md` went stale while
       drawing (e.g. a route renamed since plan 006). One stale spot
       found and fixed in the same pass: the `/progress` section lacked
       its "Out:" line; the floorplan map itself lives in the main
       checkout (`../75-hard-challenge/floorplan/`), uncommitted by
       design.

9. [ ] Cerebro: review plan 007 there.

Not in scope: app code, UI changes, plan 002/004/006 closure, new
product decisions.
