---
plan: 005-expo-ios-app
status: in-progress
created: 2026-11-28
scope: Build the v1 iPhone app (Expo, fully local) from prompt.md — challenge engine, SQLite data layer, screens, themes, entitlement + paywall, sharing, reminders, Apple Health, widgets.
supersedes: 003-mvp
---

# Plan 005 — Expo iOS app v1

Source brief: [`prompt.md`](../../prompt.md). The owner set that brief as the
goal for this session; it fixes the stack (D08) and replaces three earlier
product decisions (D09–D11, see `docs/decisions.md`). D06 (bilingual UI)
still binds: every UI string goes through `src/i18n`.

## 1. File structure

```
app.json                     Expo config (plugins, entitlements, usage strings)
src/
  app/                       Expo Router routes only (screens)
    _layout.tsx              providers, DB bootstrap, hydration, gates
    index.tsx                redirect → onboarding or today
    onboarding.tsx           4-step, <60 s first run
    (tabs)/                  today · progress · photos · settings
    day/[dayKey].tsx         past-day view + backfill
    restart.tsx              non-shaming restart flow
    paywall.tsx              paywall modal
    attempts/                history list + detail
    challenges/              library, editor, start-new
    photos/compare.tsx       before/after
    share.tsx                share-card composer
    settings/                reminders, health, appearance, day-end, privacy
    dev.tsx                  dev tools (__DEV__ only)
  config/app.ts              trial length, product id, price label, app group…
  engine/                    PURE challenge engine + tests (no RN imports)
  challenges/                JSON schema types, validator, built-in templates (.json)
  entitlement/               pure state machine + tests, service, store providers
  data/                      SQLite db, migrations, repositories (interfaces + impl)
  services/                  notifications, health, photos, share, widget, clock,
                             export/import, haptics
  state/                     Zustand stores hydrated from repositories
  theme/                     tokens, presets, provider
  components/                component library (only tokens, no raw values)
  i18n/                      en + es dictionaries
targets/widget/              WidgetKit target (Swift), reads App Group summary
```

## 2. SQLite schema (v1)

All tables: `id TEXT PRIMARY KEY` (UUID v4), `created_at`, `updated_at`
(epoch ms), `deleted_at` (nullable). Migrations are ordered SQL steps keyed
by `PRAGMA user_version`, each run inside a transaction.

| Table        | Columns (besides the common ones)                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `settings`   | `key` UNIQUE, `value` (JSON text)                                                                                                                                                                  |
| `challenges` | `source` (`builtin`/`custom`/`imported`), `name`, `definition_json`                                                                                                                                |
| `attempts`   | `challenge_id`, `attempt_number`, `definition_json` (snapshot), `difficulty_json` (snapshot), `start_day_key`, `status` (`active`/`completed`/`failed`/`abandoned`), `ended_day_key`, `end_reason` |
| `task_logs`  | `attempt_id`, `day_key`, `task_id`, `value` REAL, `text`, `source` (`manual`/`health`), `timer_started_at`; UNIQUE(`attempt_id`,`day_key`,`task_id`)                                               |
| `day_notes`  | `attempt_id`, `day_key`, `text`; UNIQUE(`attempt_id`,`day_key`)                                                                                                                                    |
| `photos`     | `attempt_id`, `day_key`, `task_id`, `file_name` (relative to `Documents/photos/`), `width`, `height`                                                                                               |
| `reminders`  | `kind` (`task`/`end_of_day`), `task_id`, `time` (`HH:MM`) or `lead_minutes`, `enabled`                                                                                                             |

Photo rows store a relative file name, never an absolute URI: the iOS
container path changes across app updates.

## 3. Challenge JSON schema (portable, versioned)

```jsonc
{
  "schemaVersion": 1,
  "id": "uuid",
  "name": "75 Hard" | { "en": "...", "es": "..." },
  "description": "…",
  "durationDays": 75,
  "tasks": [
    { "id": "workout-outdoor", "type": "checkbox|counter|timer|photo|note",
      "title": "…", "target": 45, "unit": "min", "step": 1,
      "optional": false,
      "health": { "kind": "workout", "minMinutes": 45, "outdoor": true } }
  ],
  "difficulties": [
    { "id": "hard", "name": "Hard", "passRatio": 1, "allowedMisses": 0,
      "onMiss": { "type": "restart" } },
    { "id": "medium", "passRatio": 1, "allowedMisses": 3,
      "onMiss": { "type": "rollback", "days": 7 } },
    { "id": "soft", "passRatio": 0.8, "allowedMisses": 0,
      "onMiss": { "type": "continue" } }
  ],
  "defaultDifficultyId": "hard"
}
```

Day pass: `doneRequired >= ceil(passRatio × requiredCount)`. A failing
closed day first spends a grace miss (`allowedMisses`), then applies
`onMiss`: `restart` fails the attempt, `rollback` removes N credited days,
`continue` counts the day anyway. Unknown `schemaVersion` values are
rejected on import with a clear message.

## 4. Entitlement state machine

Inputs: `firstLaunchAt` (Keychain), `purchased` (Keychain cache, re-verified
with StoreKit), `lastSeenAt` (Keychain, anti clock-rollback), `now`,
config (`trialDays`, `noticeDays`).

```
            first launch (no keychain record)
                      │ write firstLaunchAt
                      ▼
   ┌──────── trial_active(daysLeft) ── now ≥ trialEnd ──► trial_expired
   │  daysLeft ≤ noticeDays → gentle paywall once/day          │
   │                                                          │
   └── purchase / restore ──► purchased ◄── purchase / restore┘
```

`trialEnd = endOfLogicalDay(firstLaunchAt + trialDays)` so a trial never
ends mid-day. `effectiveNow = max(now, lastSeenAt)`. `isUnlocked(feature)` is
the only gate: viewing is always allowed; check-ins, new attempts, new or
imported challenges need `trial_active` or `purchased`. Data is never
touched by the entitlement layer.

## Commit checklist

- [ ] 1. Scaffold Expo app, tooling (TS strict, ESLint, Prettier, Jest), decisions D08–D11.
- [ ] 2. Challenge engine + exhaustive tests; challenge schema + templates.
- [ ] 3. Entitlement state machine + tests.
- [ ] 4. Data layer: SQLite migrations, repositories.
- [ ] 5. Theme tokens, presets, component library, i18n.
- [ ] 6. Core screens: onboarding, today, progress, attempts, restart, day detail, challenges.
- [ ] 7. Entitlement service, StoreKit provider, paywall.
- [ ] 8. Photos, sharing, export/import.
- [ ] 9. Reminders.
- [ ] 10. Apple Health provider.
- [ ] 11. Widgets (WidgetKit target + App Group summary).
- [ ] 12. Docs: README, THEMING.md, privacy summary, limitations; self-review.
