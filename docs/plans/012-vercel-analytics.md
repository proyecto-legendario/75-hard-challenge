---
plan: 012-vercel-analytics
status: done
created: 2026-12-06
scope: Vercel Web Analytics on the hardline-webpage landing — script include on all six pages, project toggle, docs refresh
reviewer: @Drakjoakas (Joaquín Sandoval)
---

# 012 — Vercel Analytics on the landing

## Goal

Measure landing traffic with Vercel Web Analytics: enable it on the
`hardline-webpage` Vercel project and inject the one script include on
all six pages. Read the numbers in the Vercel dashboard; the monthly
read joins the existing AI-prompt check cadence in
`docs/marketing/strategy-map.md`.

Why it is allowed: plan 011's non-goal ("no analytics, no tracking
scripts — D10 spirit") was site-scoped caution, and the owner now
explicitly wants analytics on the landing. D10 itself binds the app
(no network except StoreKit) — the app is untouched. Vercel Web
Analytics is cookieless and collects no PII, so the site's static,
no-backend character survives.

## Owner decisions (defaults apply unless changed at approval)

1. **Tool: Vercel Web Analytics** (cookieless, no PII, same platform
   already hosting the site, zero new dependencies — the include is a
   single script tag). Alternatives needing a backend or self-hosting
   are out: they break the static-only rule for zero marginal insight.
2. **Free tier limits**: hobby Web Analytics has a monthly event cap
   (verify the current number at enablement; historically ~2,500
   events/mo). If exceeded, the default is to accept truncated data
   and revisit only if landing traffic justifies it — not to pay.
3. **Disclosure**: keep the site's no-privacy-page status. The
   cookieless script does not require a banner under GDPR/ePrivacy
   common interpretations. If the owner prefers a visible note, it
   becomes a small footer line on all pages — say so at approval.
4. **Speed Insights**: out of scope. Analytics only.

## Non-goals

- No changes to the app repo's `src/` or to D10's app-side meaning.
- No new JS beyond the one analytics include (calculator stays the
  only functional script).
- No event tracking, funnels, or custom events — pageview analytics
  only.
- No backend, no cookies, no third-party scripts.

## Commit checklist

1. [x] Orchestrator: enable Web Analytics on the Vercel project
       `hardline-webpage` (via `vercel api` / dashboard fallback to owner
       action if the API path is gated). Confirm the event cap in the
       response and log it in this plan's notes.
2. [x] Verify the exact static-site snippet from Vercel's current docs
       (`/_vercel/insights/script.js` include) before injecting — never
       from memory.
3. [x] Add the include to all six pages: `index.html`,
       `es/index.html`, `compare.html`, `es/compare.html`,
       `calculator.html`, `es/calculator.html` — same position in each
       (`</head>` or `</body>`, consistent with Vercel's recommendation).
       One builder, one commit: `feat(site): vercel web analytics include`.
4. [x] `README.md` (webpage repo) Rules section: amend "No backend, no
       analytics, no tracking scripts" to record the exception — cookieless
       Vercel Web Analytics on the landing, app repo still fully D10.
5. [x] `docs/marketing/strategy-map.md`: channels/KPI tables gain the
       analytics read — monthly, alongside the AI-prompt check; note the
       event cap.
6. [x] Docs refresh (same commit as 4–5): plan 012 checkboxes ticked in
       the app repo; both repos pushed. Verify the live site serves the
       include and the Vercel dashboard records the first pageviews.

## Planned parallel split (after approval)

Small plan, no parallelism: the orchestrator runs items 1–2 (Vercel
toggle + snippet verification), then one builder runs items 3–5 in a
single pass, then the orchestrator pushes, verifies live (item 6) and
closes the plan. No dependent units, no fan-out.
