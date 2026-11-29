# Decisions

Append-only log. A superseded decision stays with its number and a
`superseded-by` note; never edit history in place.

## Index

| Id | Title | Status | Date |
| --- | --- | --- | --- |
| D01 | mi-lana agent scaffolding | active | 2026-11-09 |
| D02 | stack deferred | active | 2026-11-09 |
| D03 | English-only writing | active | 2026-11-28 |
| D04 | strict fail rule | active | 2026-11-28 |
| D05 | individual accounts | active | 2026-11-28 |
| D06 | bilingual UI: Spanish and English | active | 2026-11-28 |
| D07 | day boundary: local device midnight | active | 2026-11-28 |

## Format

```
## DNN — short title (YYYY-MM-DD)
Status: active | superseded-by-DNN
Decision. Context. Consequences.
```

## D01 — mi-lana agent scaffolding (2026-11-09)

Status: active

Repo adopts the mi-lana agent setup verbatim: `.opencode/opencode.jsonc` with
orchestrator (default primary), locator, builder and reviewer agents,
deny-by-default permissions, env reads denied, same opencode-go model roster.
Delegation briefs in megacave (Classical Chinese 文言文); reports in megacave;
user-facing relay in caveman.

Consequences: anyone cloning the repo gets identical agent behavior. The
migration agent is intentionally absent until a database exists.

## D02 — stack deferred (2026-11-09)

Status: active

No stack chosen yet. Prompts and `AGENTS.md` carry `TBD (stack)` placeholders.
First implementation plan must record the stack, its invariants and its
commands in `AGENTS.md` and here.

## D03 — English-only writing (2026-11-28)

Status: active

All docs, plans, commit messages and agent reports in this repo are written
in English. Owner decision taken when approving plan 002; kuent's
Spanish-UI conventions are not carried over. The UI language itself is still
open and will be decided in plan 003.

## D04 — strict fail rule (2026-11-28)

Status: active

The challenge is enforced strictly: any unchecked daily task at the end of a
day fails that day, and a failed day restarts the attempt at day 1. Past
attempts are archived, never deleted, so history accumulates. Configurable
leniency (pauses, cheat days, partial credit) is deliberately out of scope for
v1. Consequence: the streak counter is derived from passing days only, and
the product carries no "resume where you left off" concept.

## D05 — individual accounts (2026-11-28)

Status: active

One account per person; each account sees only its own attempts, days and
photos. No sharing, groups, or accountability-partner features. Rationale:
75 Hard is an individual challenge, so multi-user scoping and RLS beyond
owner-own rows would be complexity with no product value. Owner decision
taken with plan 003 review.

## D06 — bilingual UI: Spanish and English (2026-11-28)

Status: active

The UI ships in both Spanish and English with a language switch. Writing
(D03) stays English-only regardless of UI language. Consequence: every user
-facing string goes through a locale dictionary from day one; no hard-coded
UI text. Default language choice is left to plan 003 implementation.

## D07 — day boundary: local device midnight (2026-11-28)

Status: active

A day closes at local midnight on the user's device. No per-user timezone
setting in v1. Accepted trade-off (see known-limitations #5): timezone
travel mid-attempt shifts the boundary. Owner decision taken with plan 003
review.
