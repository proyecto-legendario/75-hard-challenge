# Hardline — 75 Hard challenge tracker (iPhone)

A fully local iPhone app for the [75 Hard](https://75hard.com) challenge and
challenges like it. Pick a challenge and a difficulty, tick off a daily
checklist, and keep the streak. No account, no server, no tracking. Free
forever; a one-time purchase unlocks sharing your progress grid.

- **Built-in challenges:** 75 Hard, 75 Medium, 75 Soft — plain JSON data in
  `src/challenges/templates/`, run by the same engine as custom challenges.
- **Difficulty is data** (D09): Hard (any miss restarts at Day 1), Medium
  (3 forgiven misses, then a 7-day setback), Soft (80 % of tasks counts the
  day, no resets). Custom challenges set their own rules.
- **Custom day end** (D11): your day can end anywhere from 21:00 to 06:00;
  streaks, resets, reminders and widgets follow it.
- Ember uses a six-stroke checkmark icon, daily task marks in Today and the
  small Home Screen widget, and slanted day marks in Progress and Original shares.
- Progress photos with before/after, book reading log with summaries and a
  Reading tab and widget add shortcut; logged pages add to the day's
  reading counter. Progress and attempt history show reading categories,
  pages logged, and water averages. Share milestone cards
  or choose Classic, black-background Recap, or a transparent grid with
  white or black text for grid sharing. Use the theme tabs to choose Original,
  Abstract, Sketch, or one of four color posters. Swipe the preview horizontally
  to browse variants within Original, Abstract, and Sketch. Sketch also offers
  Blueberry, Guava, and Mint paper colors.
- Three local reminder levels with editable schedules,
  Apple Health workouts, home and lock screen widgets, challenge
  export/import, three themes in light and dark, English and Spanish.
- App Shortcuts for checking today's progress and opening the reading and
  workout entry forms. Guided daily check-in opens Hardline for review.

## Quick start

Requirements: macOS with **Xcode 26+** (Expo SDK 58 needs Swift 6.2; 26.6
verified) and an iOS simulator runtime, **CocoaPods**, **Node 20+** (tested
with Node 25). The app runs on **iOS 16.4+** (widgets need iOS 17+). First
build setup and troubleshooting:
[AGENTS.md → Building the native app](./AGENTS.md#building-the-native-app).

```bash
npm install
npm run check          # typecheck + lint + format check + 237 unit tests
npx expo run:ios       # prebuild, pod install, build and launch on a simulator
npm start              # dev server for an installed dev build
```

The dev build loads its JavaScript from the Metro dev server, not from the
bundle inside the app:

- Open the app only while `npm start` is running.
- App error `Could not connect to the server` → Metro is not running. Fix:
  `npm start`, then reload the app in the simulator.
- Same error with Metro running → the app tries the LAN IP baked in at build
  time and the Mac's IP changed. Fix: `npx expo run:ios` to rebake the
  current IP.

This app **needs a custom development build** — Expo Go cannot load
HealthKit, StoreKit (expo-iap), Nitro modules or the WidgetKit extension.

### On a physical iPhone

1. Set your team: `APPLE_TEAM_ID=XXXXXXXXXX` in `.env.local` (git-ignored,
   loaded by Expo) or exported in the shell. Find it under Membership
   details on developer.apple.com.
2. In the developer portal (or let Xcode/EAS do it), enable for
   `com.legendario.hardline`: **App Groups** (`group.com.legendario.hardline`,
   also on `com.legendario.hardline.progresswidget`), **HealthKit**, **Push
   Notifications** (see known-limitations #24).
3. Plug in the phone and run `npm run ios:device`
   (`expo run:ios --device`), or build in the cloud:
   `npx eas-cli@latest build --profile development --platform ios`.
4. Start the dev server with `npm start` and open the app.

For the temporary TestFlight startup diagnosis build, set
`EXPO_PUBLIC_STARTUP_DIAGNOSTICS=1` during the iOS bundle/archive step. The app
then opens `/startup-diagnostics` with startup integrations held back so they
can be invoked individually or together. The TestFlight owner completed both
the individual checks and combined check without a crash. Leave this variable
unset for ordinary builds.

Plan 037 uploaded TestFlight candidate `1.0.1 (5)` with this variable unset so
the normal automatic startup path can be checked on the owner's iPhone.

To change bundle id, app group, name or product id, edit
**`src/config/product.json`** — both `app.config.ts` and the app read it. The
widget's Swift copy of the app group is in `targets/widget/Summary.swift`.

### In-app purchase

The unlock is a **non-consumable** product created in App Store Connect with
the id in `src/config/product.json` (`iap.productId`). Full steps, sandbox
testing and review notes: [`docs/app-store.md`](./docs/app-store.md). In a
dev build, run `EXPO_PUBLIC_MOCK_STORE=1 npm start` and select the
purchase marked `(dev)` to unlock grid sharing without a charge. See the
[simulator steps](docs/plans/015-grid-share-designs.md#test-grid-sharing-on-the-ios-simulator).

### Dev tools

In dev builds, Settings → Developer tools can shift the app clock (±hours,
±days), seed 20 days of demo
history, and wipe all data. The screen and every action are disabled when
`__DEV__` is false (production builds).

## Commands

| Command                              | What it does                                            |
| ------------------------------------ | ------------------------------------------------------- |
| `npm start`                          | Metro dev server for the dev client                     |
| `npm run ios` / `npm run ios:device` | Build and run on simulator / device                     |
| `npm run prebuild`                   | Regenerate `ios/` from config (`ios/` is not committed) |
| `npm run typecheck`                  | `tsc --noEmit` (strict)                                 |
| `npm run lint`                       | ESLint (expo config, `no-explicit-any` as error)        |
| `npm run format` / `format:check`    | Prettier                                                |
| `npm test`                           | Jest unit tests                                         |
| `npm run check`                      | All of the above checks                                 |

## Architecture

```
            ┌────────────── UI (src/app routes, src/features) ──────────────┐
            │  screens use only src/components + theme tokens + t()          │
            └───────────────▲─────────────────────────────▲─────────────────┘
                            │ selectors / actions         │ useTheme / useI18n
            ┌───────────────┴──────────────┐      ┌───────┴───────┐
            │ state (Zustand) appStore.ts  │      │ theme · i18n  │
            │ hydrate → evaluate → effects │      └───────────────┘
            └──┬─────────────┬─────────────┬─────────────────────────┐
               │             │             │                         │
   ┌───────────▼───┐ ┌───────▼───────┐ ┌───▼──────────────────┐ ┌────▼──────────┐
   │ engine (pure) │ │ data (SQLite) │ │ services             │ │ entitlement   │
   │ day keys,     │ │ migrations,   │ │ notifications, health│ │ pure machine, │
   │ evaluate,     │ │ repositories  │ │ photos, share,       │ │ Keychain,     │
   │ types         │ │ (interfaces)  │ │ export/import, widget│ │ StoreKit      │
   └───────────────┘ └───────────────┘ └──────────┬───────────┘ └───────────────┘
                                                  │ App Group JSON
                                      ┌───────────▼───────────┐
                                      │ targets/widget (Swift)│
                                      └───────────────────────┘
```

- **Engine** (`src/engine/`): pure TypeScript, no React Native imports.
  `evaluateAttempt({definition, rules, startDayKey, logs, now,
dayEndMinutes})` returns day states, streaks, reset events, attempt status
  and the heatmap timeline. Day keys use DST-safe civil arithmetic.
- **Challenge schema** (`src/challenges/`): portable, versioned JSON
  (`schemaVersion: 1`), validated by a hand-written parser that rejects
  newer versions with a clear error. Built-ins are JSON files.
- **Data** (`src/data/`): expo-sqlite, versioned migrations
  (`PRAGMA user_version`), repository interfaces with a SQLite
  implementation. UUID keys, `created_at`/`updated_at`/`deleted_at` on every
  table; attempts snapshot their definition and rules.
- **Services** (`src/services/`): notifications (pure planner + scheduler),
  Apple Health (`HealthProvider` interface + pure matcher), photos, share
  images, export/import, widget summary, clock (dev offset), haptics.
- **Entitlement** (`src/entitlement/`): pure state machine
  (`free` / `purchased`), Keychain storage,
  `PurchaseProvider` interface with a StoreKit (expo-iap) implementation.
  `isUnlocked(feature)` (via `useUnlocked` / `useGate`) is the only gate;
  it gates only the grid share — everything else is free.
- **State** (`src/state/appStore.ts`): Zustand store hydrated from
  repositories. Every write: repository → reload → engine → side effects
  (widget summary, reminder schedule, completion archiving).
- **Widgets** (`targets/widget/`): SwiftUI WidgetKit extension reading a
  compact JSON summary from the App Group; never the database.
- **App Intents** (`modules/daily-check-in/ios/`): Swift actions published
  through Expo prebuild. Progress reads the widget summary. App Intents
  that open entry forms pass a fixed destination to the Expo router.
- **Network**: none except StoreKit. No analytics, no backend.

The design record — file structure, SQLite schema, challenge JSON schema and
the entitlement state machine — is in
[`docs/plans/005-expo-ios-app.md`](./docs/plans/005-expo-ios-app.md). Theming:
[`THEMING.md`](./THEMING.md).

## Tests

`npm test` runs 237 tests:

- **Engine**: day keys across DST (spring gap, fall repeat), custom day end
  crossing midnight and 22:00 ends, every difficulty mode, grace/rollback/
  restart, backfill, opening the app after several days, clock set ahead
  and back, timezone moves west and across the date line, completion and
  final-day states.
- **Entitlement**: free by default, purchase persists, reinstall,
  grid-share gate on/off.
- **Schema**: templates, validation errors, newer-version rejection,
  round-trip export.
- **Data**: real migrations and repository SQL against `node:sqlite`.
- **Services**: reminder planning (day end, DST, caps), Health matching,
  widget summary.
- **Theme**: WCAG contrast for every preset in light and dark.

## Privacy

Everything stays on the device unless the user shares it. App Store privacy
answer: **Data Not Collected**. Details and the privacy policy to host:
[`docs/app-store.md`](./docs/app-store.md),
[`docs/privacy-policy.md`](./docs/privacy-policy.md).

## Not done, not verified, assumed

See [`docs/known-limitations.md`](./docs/known-limitations.md). In short:
the app builds with Xcode 26 and launches on the iOS simulator; StoreKit,
HealthKit, notifications and widgets still need a device pass, and a few
product trade-offs (date-line travel,
on-device purchase trust) are documented with their mitigations.

## Documentation layout

| Path                                          | Kind                                                                                   |
| --------------------------------------------- | -------------------------------------------------------------------------------------- |
| `prompt.md`                                   | the v1 product brief                                                                   |
| `docs/plans/`                                 | numbered, frozen plans with commit checklists                                          |
| `docs/decisions.md`                           | append-only decision log                                                               |
| `docs/use-cases.md`, `docs/user-flows.md`     | living docs with Mermaid diagrams                                                      |
| `docs/screens.md`                             | living doc: one section per route, with a navigation graph                             |
| `docs/known-limitations.md`                   | living doc: gaps, trade-offs, assumptions                                              |
| `docs/app-store.md`, `docs/privacy-policy.md` | release setup                                                                          |
| `store/`                                      | App Store listing text and product-page images (EN + ES), with their render script     |
| ~~`docs/marketing/`~~                         | moved to [`hardline-webpage`](https://github.com/proyecto-legendario/hardline-webpage) |
| `THEMING.md`                                  | how to change the look                                                                 |

All docs and writing in this repo are in English (D03); the app UI is
English and Spanish (D06).

## How agents work in this repo

- `opencode` starts with the **orchestrator** as the default primary agent. It
  reads the docs, drafts a numbered plan in `docs/plans/`, and stops for your
  explicit approval before any implementation work.
- After approval it delegates to subagents with narrow write scopes
  (`locator` read-only search, `builder` edits `src/**` + plan checkboxes,
  `reviewer` read-only diff review) and keeps the plan checklist in sync.
- Every plan's checklist ends with a docs-refresh item; living docs never lag
  the code, and a plan is not closed while they do.
- Each plan runs in its own git worktree on a feature branch
  (`../75hard-NNN-slug`), so several plans can proceed in parallel; it merges
  back to `main` with `--no-ff`.
- Every agent denies reads of `*.env` files. The orchestrator asks before
  `git push`, `git reset --hard` and `git clean`.
- Full setup and portability notes: [`.opencode/README.md`](./.opencode/README.md).
- Repo rules for agents: [`AGENTS.md`](./AGENTS.md). `CLAUDE.md` imports it,
  so Claude Code follows the same rules.

The Exercise tab groups manual entries and Apple Health workouts by logical day
and shows the daily minutes. Add an activity from a workout task's drawer in
Today, or from the Exercise tab or medium widget, where a Task field files it
under a workout task. Apple Health workouts appear under the task they
checked off.
Progress and shared progress grids show the three activity types with the most
logged minutes in the attempt.

### Test daily check-in on iOS

Start an active challenge in a development build. In Developer Tools, choose
**Test daily check-in** to queue an addition of two units to the first counter
through the native inbox. Review the value, change the amount, then save and
check Today. In Apple Shortcuts, use **Review Daily Check-in** to test the
system entry point with a checklist task. See [plan 018](docs/plans/018-siri-daily-check-in.md)
for device and voice coverage.

### Use App Shortcuts on iOS

Open Hardline once to complete setup and publish progress, then find
**Hardline** in Apple Shortcuts. App Shortcuts have English and Spanish
titles and Siri phrases.

- **Check Progress** reports today's challenge day and the completed and
  total required tasks without bringing Hardline to the foreground. If the
  saved summary has expired, open Hardline to refresh it.
- **Log Reading** opens the reading form for the current logical day.
  Choose an eligible reading task if prompted, then submit the entry.
- **Log Workout** opens the manual workout form. Choose an activity, enter
  minutes, and save. The form defaults to the current logical day.

See [plan 020](docs/plans/020-focused-app-intents.md) for the App Intents
architecture and validation scope.
