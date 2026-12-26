# Decisions

Append-only log. A superseded decision stays with its number and a
`superseded-by` note; never edit history in place.

## Index

| Id  | Title                                | Status            | Date       |
| --- | ------------------------------------ | ----------------- | ---------- |
| D01 | mi-lana agent scaffolding            | active            | 2026-11-09 |
| D02 | stack deferred                       | superseded-by-D08 | 2026-11-09 |
| D03 | English-only writing                 | active            | 2026-11-28 |
| D04 | strict fail rule                     | superseded-by-D09 | 2026-11-28 |
| D05 | individual accounts                  | superseded-by-D10 | 2026-11-28 |
| D06 | bilingual UI: Spanish and English    | active            | 2026-11-28 |
| D07 | day boundary: local device midnight  | superseded-by-D11 | 2026-11-28 |
| D08 | stack: Expo iOS app, fully local     | active            | 2026-11-28 |
| D09 | data-driven difficulty modes         | active            | 2026-11-28 |
| D10 | no accounts, on-device only          | active            | 2026-11-28 |
| D11 | custom day end                       | active            | 2026-11-28 |
| D12 | one-time purchase after in-app trial | superseded-by-D13 | 2026-11-28 |
| D13 | free core, paid sharing              | superseded-by-D14 | 2026-12-05 |
| D14 | free core, grid-share-only unlock    | superseded-by-D15 | 2026-12-08 |
| D15 | all features free, including sharing | active            | 2026-12-25 |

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

Status: superseded-by-D08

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

Status: superseded-by-D09

The challenge is enforced strictly: any unchecked daily task at the end of a
day fails that day, and a failed day restarts the attempt at day 1. Past
attempts are archived, never deleted, so history accumulates. Configurable
leniency (pauses, cheat days, partial credit) is deliberately out of scope for
v1. Consequence: the streak counter is derived from passing days only, and
the product carries no "resume where you left off" concept.

## D05 — individual accounts (2026-11-28)

Status: superseded-by-D10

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

Status: superseded-by-D11

A day closes at local midnight on the user's device. No per-user timezone
setting in v1. Accepted trade-off (see known-limitations #5): timezone
travel mid-attempt shifts the boundary. Owner decision taken with plan 003
review.

## D08 — stack: Expo iOS app, fully local (2026-11-28)

Status: active

Expo (dev builds) + React Native + TypeScript strict, Expo Router,
expo-sqlite with versioned migrations, Zustand, expo-notifications,
react-native-view-shot + expo-sharing, `@kingstinct/react-native-healthkit`,
WidgetKit via `@bacons/apple-targets`, expo-secure-store, StoreKit via
`expo-iap` behind a `PurchaseProvider` interface. No backend, no network
except StoreKit. Source: the owner's brief in `prompt.md` (plan 005).
Supersedes D02.

## D09 — data-driven difficulty modes (2026-11-28)

Status: active

Difficulty is data on the challenge definition: `passRatio`,
`allowedMisses`, `onMiss` (`restart` | `rollback N days` | `continue`).
Presets: Hard (strict, any miss restarts — the old D04 rule, still the
default for 75 Hard), Medium (3 grace misses, then a 7-day rollback), Soft
(80 % of tasks passes a day, no reset). Attempts stay archived, never
deleted. Supersedes D04.

## D10 — no accounts, on-device only (2026-11-28)

Status: active

The app has no accounts, sync or sharing of data between users. All data
lives in SQLite and the app's Documents directory. UUID keys, timestamps
and soft-delete columns on every table keep a future sync possible.
Supersedes D05 (accounts were a backend-era assumption).

## D11 — custom day end (2026-11-28)

Status: active

The user picks when their day ends (21:00–06:00, default midnight). The
engine maps instants to a logical day key using local wall-clock time minus
that offset, so DST never shifts a day. Logs keep the day key they were
written with. Supersedes D07; the travel caveat from D07 still applies.

## D12 — one-time purchase after in-app trial (2026-11-28)

Status: superseded-by-D13

Free trial from first launch (default 10 days, config), then one
non-consumable lifetime unlock. First-launch date lives in the Keychain so
reinstalls do not reset the trial. Expiry gates new check-ins and new
challenges only; history, photos and progress stay readable forever.

## D13 — free core, paid sharing (2026-12-05)

Status: superseded-by-D14

The app is free forever; no trial. One non-consumable lifetime unlock
gates sharing — progress-photo, milestone and grid cards to social media —
and, when a later plan ships it, duo challenges ("do the challenge with
someone else"). Tracking, history, widgets and export/import stay free.
The gate mechanism survives from D12: everything locked goes only through
`isUnlocked()`. Owner decision taken 2026-12-05 while reviewing the
go-to-market plan (now in the
[`hardline-webpage`](https://github.com/proyecto-legendario/hardline-webpage)
repo, `docs/marketing/strategy-map.md`): the paywall sits at
the moment of highest willingness to pay — showing off progress. The
watermark-hybrid alternative (free watermarked sharing, paid clean cards)
was considered and declined by the owner; free users therefore do not
generate branded share cards. Consequences: the entitlement machine loses
its trial states, the first-launch Keychain date is no longer needed, and
the marketing money model moves from trial-conversion to unlock-conversion
per install cohort. Duo challenges must still obey D10 (no network): a
local design, not a shared backend.

## D14 — free core, grid-share-only unlock (2026-12-08)

Status: superseded-by-D15

The app is free forever; no trial (as in D13). One non-consumable
lifetime unlock gates **only sharing the progress grid to social
media** — both entry points (progress tab and attempt detail). Photo
sharing and milestone cards are free; D13's wider gate (all three
share surfaces) is narrowed accordingly. Everything else — tracking,
history, widgets, export/import — stays free. The gate mechanism
survives from D12/D13: everything locked goes only through
`isUnlocked()`. Duo challenges, when a later plan ships them, join the
same unlock. Owner decision taken 2026-12-08, approving plan 013
(which supersedes proposed plan 008). Supersedes D13.

## D15 — all features free, including sharing (2026-12-25)

Status: active

Hardline has one free version. The owner chose to distribute it without
payments or payout setup. This supersedes D14 and the commerce portion of
D08. The app no longer needs StoreKit, a purchase flag, a trial clock or a
restore path. A previous TestFlight install may leave an unused Keychain
item. The app neither reads nor changes it.

Every grid layout, background and export option is available from the
first eligible attempt. Milestones still depend on progress. Screen capture
protection still covers the grid composer on iPhone. Users choose when and
where to share via the iOS share sheet. See [plan 039](plans/039-free-app-store-release.md).
