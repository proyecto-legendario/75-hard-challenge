---
plan: 011-hardline-webpage
status: done
created: 2026-12-06
scope: new repo ../hardline-webpage (GitHub org proyecto-legendario, Vercel-hosted) — home for all marketing/landing efforts; folds in and supersedes plans 009 and 010
reviewer: @Drakjoakas (Joaquín Sandoval)
---

# 011 — hardline-webpage: marketing repo + landing site

## Goal

One new repository, `../hardline-webpage`, holding every marketing and
landing effort: the marketing corpus (moved from this repo's
`docs/marketing/`), the marketing copy packages (plan 009's deliverables),
and the agent-ready static landing site (plan 010's spec). This plan
**supersedes 009 and 010** — both were `proposed`, never executed; their
checklists fold into this one and execute in the new repo.

Why a separate repo: the app repo stays product-only (D10 on-device code,
no marketing surface mixed in); the landing is a static site with its own
deploy pipeline, its own files at the root (`llms.txt`, `pricing.txt`,
`robots.txt`), and its own living docs. Keeping them apart keeps the app
repo clean and the site deployable without touching the app.

## What the January window needs (from the measured docs)

- Search split (`search-demand.md`): App Store serves direct terms; Google
  "best 75 hard app" + AI prompts need the landing + compare page.
- AI answers cite webpages, never App Store listings — `llms.txt`,
  `pricing.txt`, dated answer blocks are the only entry.
- Spanish demand measured at MX 79 %, ES 75 % — EN + ES pages (D06 wedge).
- Season: heavy Dec 26 – Mar 15; landing must be live and submitted to
  Search Console / Bing / Brave before Dec 26.
- Money model D13: free tracking, one-time unlock gates sharing; site
  pricing copy follows whatever the owner sets in App Store Connect
  (suggested $9.99–$14.99 range until set).
- Trademark rule: no "75 hard" phrase in domains or claims beyond factual
  references (44Seven Media owns the mark).

## Owner decisions (defaults apply unless changed at approval)

1. **`../hardline-webpage` is a fresh git repo under the GitHub
   organization `proyecto-legendario`** (owner decision, Dec 2026):
   `git init` locally, then `gh repo create proyecto-legendario/hardline-webpage`
   and push. Single `main` branch, conventional commits. No worktree
   needed — the new repo is its own checkout; this plan is the only plan
   running there.
2. **Move, not copy**: `docs/marketing/` (`strategy-map.md`,
   `search-demand.md`, `data/`) relocates to
   `hardline-webpage/docs/marketing/`. This repo keeps a one-line pointer
   in `README.md`; git history preserves the originals. Default: move.
3. **Supersede 009 and 010**: both remarked `superseded-by-011` in the
   same commit that starts this plan. Default: yes.
4. **Domain** (from strategy-map open decision 3, unchanged): buy
   `hardline75.com` (canonical), `hardlinetracker.com` (301), optional
   `hardline.fit`, optional `75daychallenge.io` — ≤ $100/yr, owner's
   registrar, owner action. Site copy is written domain-agnostic until
   bought.
5. **Hosting: Vercel, configured in this plan** (owner decision, Dec 2026).
   The plan ships the deployable `site/` folder and configures Vercel
   itself: project created, static deploy live on a Vercel URL, done by
   the orchestrator through the Vercel MCP. `docs/marketing/hosting.md`
   shrinks to the owner-action one-pager: domain purchase (~$60/yr,
   `hardline75.com` canonical + `hardlinetracker.com` 301), DNS attach,
   ASC App Store privacy-policy URL.
6. **Where 009's paywall copy feeds 008**: `docs/marketing/paywall-copy.md`
   lives in the new repo; plan 008 (app repo, still proposed) lifts its
   strings into `src/i18n` when approved. No `src/` change in this plan.

## Non-goals

- No app code (`src/`) changes in either repo.
- No backend, no analytics, no tracking scripts on the site (D10 spirit).
- No blog/content engine — compare page + calculator only.
- No automation of the Reddit floor or the monthly AI prompt check.
- No ASA account access — the ASA plan is a document; the owner runs the
  account.

## Commit checklist

Phase 1 — repo scaffold and corpus move (lands in both repos):

1. [x] Create `../hardline-webpage`: `git init`, `README.md` (EN, D03: repo
       purpose, layout, how the site deploys), `.gitignore`, empty
       `docs/plans/` for the new repo's future plans. GitHub repo
       `proyecto-legendario/hardline-webpage` created and pushed.
2. [x] Move this repo's `docs/marketing/` (strategy-map, search-demand,
       `data/`) into `hardline-webpage/docs/marketing/`; commit in the new
       repo; this repo's commit removes the folder and adds a README pointer
       to `../hardline-webpage`.
3. [x] Mark `docs/plans/009-*.md` and `docs/plans/010-*.md`
       `superseded-by-011`; update `AGENTS.md` "Active plan" pointer and
       `README.md` documentation layout (this repo, same commit as 2).

Phase 2 — marketing foundation (plan 009 folded in, new repo):

4. [x] `.agents/product-marketing.md` v1 — one-liner, audience, competitor
       landscape (official, Reset75, BeHard, Her 75, Pure 75, Coty),
       differentiation (one-time unlock, on-device, bilingual, data-driven
       difficulty), customer language, brand voice, proof points, goals, Paid
       Ads section (ASA: $20–30/day, breakeven CPI gate from strategy-map;
       agent drafts, never touches the account). Changelog: v1 initial.
5. [x] `docs/marketing/aso-listing.md` — App Store package, EN + ES: name +
       subtitle options, 100-char keyword field, description, screenshot
       shot-list (order, captions, before/after proof per the app repo's
       `docs/screens.md` routes), promotional copy.
6. [x] `docs/marketing/asa-plan.md` — exact-match campaign; ad groups: direct
       (EN), variants, competitor, free-intent, Spanish (MX + ES); keywords +
       negatives from the search-demand tiers; budget pacing to the measured
       curve (Dec 26 – Mar 15 heavy, dark Oct–Nov); unlock-revenue gate rule;
       naming convention.
7. [x] `docs/marketing/paywall-copy.md` — D13 paywall: headline, body, price
       framing, CTA, objection lines ("why pay to share?"), EN + ES. Written
       to be lifted into `t()` keys by plan 008 unit B (app repo).

Phase 3 — landing site (plan 010 folded in, new repo, `site/`):

8. [x] `site/` skeleton: `index.html` (EN) — positioning answer block first
       ("Hardline is a 75 Hard tracker for iOS…"), features, proof, App Store
       CTA; `site/es/index.html` (ES) same structure from the context doc's
       translations. Hand-written static HTML + CSS, no framework, no build
       step; the only JS is the calculator.
9. [x] `site/compare.html` — "Hardline vs the official 75 Hard app" with the
       measured price table (75-day-run cost bars), factual references only.
10. [x] `site/llms.txt` + `site/pricing.txt` at the root; pricing.txt
        machine-readable (free tracking; one-time unlock; price range;
        trial: none — D13).
11. [x] `site/robots.txt` (one wildcard allow rule) + `site/sitemap.xml`.
12. [x] JSON-LD on every page: `SoftwareApplication`, `Organization`,
        `FAQPage` on index; dated "Last updated" on all pages.
13. [x] Calculator page `site/calculator.html`: start date → 75-day finish
        date + countdown, vanilla JS, `<noscript>` text explanation so agents
        read the logic. Own page — linkable, cited, no conflict with `index`.
14. [x] Accessibility + agent-readability pass: semantic landmarks, labelled
        controls, no content baked into images, proof as selectable text.
15. [x] Local verification: link check, tidy/validator pass, an
        agent-readability scan of `site/`; screenshot review in Plannotator
        for the owner.
16. [x] `docs/marketing/hosting.md` — owner actions only: domain purchase
        (buy list + 301 plan), DNS attach at Vercel, ASC privacy-policy URL.
17. [x] Vercel ship (orchestrator, Vercel MCP): project `hardline-webpage`
        created from the repo, static deploy of `site/` live on a Vercel URL
        (placeholder domain until the owner buys `hardline75.com`).

Phase 4 — close-out:

18. [x] Docs refresh, same commit as the work: strategy-map channel table
        marks the landing shipped (Vercel URL until domain bought);
        search-demand "Get real numbers" gains the GSC/Bing/Brave submission
        steps; new-repo README lists layout; app-repo README pointer stays
        accurate. `npm run check` passes in the app repo (docs-only change
        there, still the gate).

## Planned parallel split (after approval)

Two repos, one plan. Six builders max (owner decision, Dec 2026).

- **Phase 1 — one builder**: items 1–3 (scaffold + move + supersede),
  sequential, done by the orchestrator (git and cross-repo mechanics).
- **Phase 2 item 4 — one builder**: the context doc. First and alone —
  everything else reads it.
- **Wave 2 — six builders in parallel** after item 4's report:
  - builder A: `aso-listing.md` (5)
  - builder B: `asa-plan.md` (6)
  - builder C: `paywall-copy.md` (7)
  - builder D: index EN + ES + JSON-LD (8, 12)
  - builder E: compare page (9)
  - builder F: calculator page + noscript (13)
    Six distinct file sets, no shared files.
- **Wave 3 — one builder after D's report**: root files + robots/sitemap
  (10, 11) — needs the page list for `sitemap.xml`.
- **Reviewer — one pass after all builders**: diff review against the
  context doc, ai-seo structure rules, D03/D06, the trademark rule, and
  the a11y/agent-readability pass (14, 15) before the owner's Plannotator
  review. Hosting one-pager (16) and docs refresh (18) land with the
  review fixes. Item 17 (Vercel) is the orchestrator's, after the
  reviewed `site/` merges.

Max parallel: six builders. Dependencies: item 4 → wave 2; item 8 →
item 10–11; all builders → reviewer → Vercel ship.
