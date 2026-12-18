---
plan: 026-apple-api-market-subagent
status: done
created: 2026-12-17
scope: read-only Apple Search Ads + App Store Connect API exports wired to a new market subagent — scripts and report convention land in ../hardline-webpage, agent definition in the global opencode config
---

# 026 — Apple APIs → market subagent (read-only)

> Originally numbered 013; renumbered to 026 after the parallel app
> stream landed its own `013-grid-share-paywall.md`.

## Goal

Connect the Apple Search Ads API and the App Store Connect API to a new
`market` subagent, **read-only in both directions**: the subagent pulls
spend, search-term and revenue data through local export scripts,
computes the breakeven CPI and the D13 unlock-revenue gate, and drafts
kill/scale recommendations. Every write action (ASA budgets, bids,
listing changes, submissions) stays with the owner. The
`asa-plan.md` rule — "agents never touch the ASA account" — is
unchanged and now enforced by deny-by-default permissions, not just prose.

## Owner decisions

1. **Read-only, both APIs (recommended).** The subagent never holds a
   credential that can write. Read-write would require amending
   `asa-plan.md` and widening trust; not proposed.
2. **Home of the pieces:** everything lives in `../hardline-webpage` —
   export scripts, gate module, report data, `reports.md`, and the
   agent definition in that repo's own `.opencode/` (created by this
   plan: `opencode.jsonc` + `prompts/market.md`). The marketing agent
   is defined in the marketing repo, version-controlled and reviewed
   like the app repo's `.opencode/`; sessions opened in
   `hardline-webpage` get it. Repo-level config also restores
   deny-by-default permission entries with relative paths
   (`docs/marketing/**`, `npm run apple:*`) instead of the
   prompt-level-only denial the global loop agents rely on.
3. **Mechanism: plain TypeScript scripts** run by the subagent via
   shell. Community MCP servers for ASA/ASC are unverified; a custom MCP
   server is deferred until a second consumer exists.
4. **Credentials, owner-created, never in any repo:** ASA OAuth client
   (client id + secret, created in the ASA dashboard); ASC API key
   (`.p8` + key ID + issuer ID, Users and Access → Integrations; start
   with a read-capable role, add a Finance-role key only if the Sales
   Reports endpoint rejects it). Storage: `../hardline-webpage/.env.local`
   (git-ignored) for ids/secrets; the `.p8` at `~/.private_keys/`
   outside both repos. Agents may read neither.
5. **Model:** `market` runs free-first, like `locator` — the work is
   bounded (deterministic exports, gate math in `gate.ts`, decision
   rule quoted verbatim from the strategy map), so it does not need a
   reasoning tier. Active: `opencode-go/hy4-flash-free#high` ($0,
   tested correct in kuent). Paid fallback (commented, hand-swapped):
   `opencode-go/glm-5.3-flash#high`. Decision-day line (also
   commented): `opencode-go/gpt-6-luna#high`, swapped in for the
   partial-numbers money read of the Jan 15 kill/scale week. The
   `model-fallback` plugin does not manage `market`; the commented
   lines are hand-swapped like `locator`'s. A quota flip mid-run is
   not rescued and is tolerated: exports land in files, the run is
   re-run.
6. **No nested delegation:** repo-level placement in the marketing
   repo makes the earlier one-hop `scout` idea moot — `scout` is
   defined per-repo in the app repo's `.opencode/`, absent from
   `hardline-webpage` sessions, and `hy4-flash-free` is scout's own
   free tier anyway. `market` is self-contained: it runs the monthly
   AI-prompt check and competitor scans with its own web tools at the
   same $0 cost. It never spawns subagents. Sibling split of market's
   own work was considered and rejected: a weekly loop does not carry
   the load to justify more roles.
7. **Timing fact:** the ASA account and the App Store Connect app
   record do not exist until the app ships (see
   `docs/known-limitations.md` #1–2 and plan 008). Scripts are built
   now, print exact owner setup steps when keys are missing, and get
   wired after launch.

## Non-goals

- Any ASA or ASC write path (budgets, bids, keywords, listing, IAP).
- A cron/automation schedule for the weekly read — manual trigger
  first; a scheduled loop is a follow-up if the manual one sticks.
- An MCP server.

## Commit checklist

Work in one worktree: `../hardline-webpage` at
`../hardline-webpage-013` (branch
`feat/013-apple-api-market-subagent`) — scripts, data convention,
marketing docs and the new `.opencode/` all land there. This plan file
and its checkboxes are the only app-repo changes.

1. [x] `../hardline-webpage/package.json` + `tsconfig.json` (strict, no
       `any`) + jest; `npm run check` there = `tsc --noEmit` + jest.
2. [x] `../hardline-webpage/apple/asa.ts`: ASA export — OAuth
       client-credentials token, then campaigns report (spend, taps,
       impressions per day) and search-term report →
       `docs/marketing/data/apple/asa-YYYY-MM-DD.json`. Missing keys →
       prints the owner setup steps from `reports.md` and exits 0.
3. [x] `../hardline-webpage/apple/asc.ts`: ASC export — ES256-signed
       JWT from the `.p8` path in env, Sales Reports endpoint →
       downloads and IAP units/proceeds →
       `docs/marketing/data/apple/asc-sales-YYYY-MM.json`. Same
       no-keys behavior.
4. [x] `../hardline-webpage/apple/gate.ts` + jest tests: breakeven
       CPI = net × u (net = price × 0.7 or × 0.85); cohort gate status
       (unlock revenue vs ASA spend); prints a kill/scale draft in
       plain numbers.
5. [x] `../hardline-webpage/.opencode/opencode.jsonc` (new, minimal —
       one agent entry): `market` — mode subagent, model
       `opencode-go/hy4-flash-free#high` (paid fallback
       `opencode-go/glm-5.3-flash#high` and decision-day line
       `opencode-go/gpt-6-luna#high` as comments), steps 12, system
       `{file:prompts/market.md}`, permissions deny-by-default: edits
       allowed only `docs/marketing/**`, shell allowed only
       `npm run apple:*` plus `git diff*`, subagent denied,
       `*.env`/`*.env.*` reads denied (`*.env.example` allowed),
       questions denied. Verify the entry and the `{file:...}` prompt
       substitution resolve; the approval gate is prompt-level, not
       runtime-enforced.
6. [x] `../hardline-webpage/.opencode/prompts/market.md`: role contract
       — run the two exports, read `docs/marketing/data/apple/`,
       compute the gate, draft the recommendation, update
       `strategy-map.md` KPIs, run the monthly AI-prompt check itself
       with web tools; reports in megacave; denial list verbatim (no
       ASA/ASC writes, no publishing, no key creation, never read or
       print `*.env*` or secrets, edits only under `docs/marketing/**`,
       shell only `npm run apple:*`, no subagents).
7. [x] `../hardline-webpage/docs/marketing/reports.md`: file naming
       convention, gate math, owner key-creation steps (ASA API client,
       ASC API key, where values live), subagent scope.
8. [x] `../hardline-webpage/.gitignore`: `.env.local`; add
       `.env.local.example` with key names only, no values.
9. [x] Living docs refresh, same commit as the work they describe:
       `../hardline-webpage/docs/marketing/strategy-map.md`
       (Measurement/KPI rows point at `reports.md`),
       `../hardline-webpage/README.md` (layout gains `apple/` and
       `.opencode/`), this plan's checkboxes. Nothing in the app repo's
       `.opencode/` changes.

## Planned parallel split (after approval)

Units A, B, C are independent — the CLI contract (`npm --prefix
../hardline-webpage run apple:asa-export` / `apple:asc-export` /
`apple:gate`) is fixed by this plan, so no unit waits on another.

- **Unit A — builder:** checklist 1–4 + 8 (scripts, gate, tests,
  gitignore/env template) in the hardline-webpage worktree.
- **Unit B — builder:** checklist 5–6 (`.opencode/opencode.jsonc` +
  prompt file) in the hardline-webpage worktree.
- **Unit C — builder:** checklist 7 + the two README/strategy-map doc
  refreshes of item 9.
- **Unit D — reviewer** after A + B + C: diff review against this plan
  and the repo invariants (read-only reach, secrets never readable or
  printable, TS strict no `any`), then `npm run check` in the
  hardline-webpage worktree (the app repo gains only this plan file).

Delegation prompts go out in megacave; every quoted path, command and
denial line stays verbatim.
