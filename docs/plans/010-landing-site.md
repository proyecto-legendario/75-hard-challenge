---
plan: 010-landing-site
status: superseded-by-011
created: 2026-12-05
scope: agent-ready static landing site in site/ — llms.txt, pricing.txt, schema, calculator, compare page, EN + ES
reviewer: @Drakjoakas (Joaquín Sandoval)
---

# 010 — Landing site (agent-ready, static)

## Goal

The landing that Google and AI answers cite, built so agents can read
it end-to-end: static HTML, semantic, no JS-walled content, machine
readable files at the root. Serves the "best 75 hard app" SERP and the
"what app tracks 75 hard" prompts, in English and Spanish (measured:
MX 79 %, ES 75 % in `search-demand.md`).

Depends on plan 009: the positioning doc and voice feed every page's
copy. 009 lands first; 010 builds against it.

## Owner decisions (defaults apply unless changed at approval)

- **Stack: hand-written static HTML + CSS + vanilla JS. No framework,
  no build step.** Static means server-rendered by construction — an
  agent with `curl` sees everything. One JS feature only: the finish
  date calculator.
- **Domain**: buy `hardline75.com`, `hardlinetracker.com`,
  `hardline.fit` (~$60/yr) — owner's registrar, per the scan in
  `strategy-map.md` open decision 3. Default: `hardline75.com` is
  canonical (brand), `hardlinetracker.com` 301s to it (owns the search
  noun without splitting the brand). Change the default by replying
  at approval.
- **Hosting**: not decided here. The plan ships a deployable static
  folder + a hosting one-pager with options and costs (Vercel/Netlify
  free tiers, Cloudflare Pages). DNS attach and the ASC App Store
  privacy-policy URL remain owner actions.
- Pricing shown on the site follows D13 and matches whatever the owner
  sets in App Store Connect; copy uses the suggested range until then.

## Non-goals

- No backend, no analytics, no tracking scripts (D10 spirit; the site
  is static files).
- No blog/content engine in this plan — one compare page and the
  calculator are the January-critical pieces.
- No automation of the Reddit floor or prompt tracking.

## Commit checklist

1. `site/` skeleton: `index.html` (EN) — positioning answer block
   first ("Hardline is a 75 Hard tracker for iOS…"), features, proof,
   App Store CTA; `es/index.html` (ES) same structure via the context
   doc's translations.
2. `site/compare.html` — "Hardline vs the official 75 Hard app" with
   the measured price table from `search-demand.md` (75-day-run cost
   bars), no trademark-phrase claims beyond factual references.
3. `site/llms.txt` + `site/pricing.txt` at the site root; pricing.txt
   machine-readable (free tracking; one-time unlock; price range;
   trial: none — D13).
4. `site/robots.txt` — one wildcard allow rule (per ai-seo: allow
   discovery; no named-crawler games) + `sitemap.xml`.
5. JSON-LD on every page: `SoftwareApplication`, `Organization`,
   `FAQPage` on index; dated "Last updated" on all pages.
6. Calculator: start date → 75-day finish date + countdown, vanilla
   JS, with a `<noscript>` text explanation so agents read the logic.
7. Accessibility + agent-readability pass: semantic landmarks, labelled
   controls, no content baked into images, proof as selectable text.
8. Local verification: link check, tidy/validator pass, and
   `npx is-agentic site/` (or equivalent scan) to confirm
   machine-readability; screenshot review in Plannotator for the owner.
9. Hosting one-pager: `docs/marketing/hosting.md` — options, free-tier
   limits, deploy commands, DNS steps for the three domains.
10. Docs refresh (same commit): `strategy-map.md` channel table marks
    the landing shipped with its URL placeholder; `search-demand.md`
    "Get real numbers" checklist gains the GSC/Bing/Brave submission
    steps tied to the live URL; `README.md` documentation layout lists
    `site/`.

## Planned parallel split (after approval, after 009 lands)

Worktree `../75hard-010-landing-site`, branch `feat/010-landing-site`.

- **Unit A — builder**: skeleton + index + ES page (checklist 1, 5).
- **Unit B — builder**: compare page + calculator + noscript (2, 6).
  Parallel with A; no shared files.
- **Unit C — builder**: root files + schema + robots/sitemap (3, 4, 5)
  once A's page structure exists — starts after A's report.
- **Unit D — reviewer** after A–C: diff review against ai-seo
  structure rules, D03/D06 (English docs, bilingual UI), the trademark
  rule, and the a11y/agent-readability pass (7, 8) before owner
  review in Plannotator.
