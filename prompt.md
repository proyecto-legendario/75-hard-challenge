# Build: 75 Hard Challenge Tracker (iPhone app, v1, fully local)

You are a senior mobile engineer and product designer. Build a production-quality
iPhone app from scratch in one pass. Make no mistakes.

> **Current scope (D15).** The owner has replaced the original trial and
> purchase requirements below. All features, including grid export, are
> free. No commerce SDK, purchase state, restore flow or trial is required.
> The original brief is retained for context. See [the current decision](docs/decisions.md#d15--all-features-free-including-sharing-2026-12-25).

## Product
A tracker for the 75 Hard challenge and custom challenges like it. The 75 Hard
rules: for 75 consecutive days, complete two 45-minute workouts (one outdoors),
follow a diet with no cheat meals or alcohol, drink 1 gallon of water, read 10
pages of nonfiction, and take a progress photo. Missing any task resets the
attempt to Day 1.

Primary users: people rebuilding discipline who want a low-friction daily
checklist; fitness-culture challengers who want strict rule enforcement; busy
parents and professionals who want an easier mode; and New Year's resolution
starters who need a fast first-run experience. The first 60 seconds of
onboarding and the Day 1 checklist matter most.

Target release: mid-December, ahead of the New Year's rush. Prioritize
reliability over breadth.

## Tech stack (fixed)
- Expo (dev builds, not Expo Go), React Native, TypeScript (strict)
- Expo Router for navigation
- expo-sqlite for all persistent data, with a simple versioned migration system
  (Drizzle ORM is acceptable if it stays lightweight)
- Zustand for in-memory state, hydrated from SQLite
- expo-notifications for reminders
- react-native-view-shot + expo-sharing for share images
- Apple Health via a maintained HealthKit library
- iOS widgets via a native WidgetKit target (@bacons/apple-targets or
  equivalent), sharing data through an App Group
- expo-secure-store (Keychain) for the trial start date and purchase flag
- In-app purchase via StoreKit using a maintained library, wrapped behind an
  interface so the implementation can change
- NO server-side code, NO backend, NO accounts

## Monetization
Free for a trial period from first launch, then a one-time lifetime purchase
(non-consumable in-app purchase) unlocks the app. No subscription.
- Trial length is a config value (default 10 days).
- Apple does not support free trials on non-consumables, so implement the
  trial in-app: store the first-launch date in the Keychain so it survives
  reinstalls.
- Entitlement service with states: trial_active (days left), trial_expired,
  purchased. All feature gating goes through one `isUnlocked()` style
  function; UI never checks purchase state directly.
- Include restore purchases, a paywall screen, and an honest "X days left"
  indicator, not a pushy one.
- When the trial ends, NEVER delete or corrupt user data. Users keep full
  read access to history, photos and progress. Gate only new check-ins and
  new challenges until purchase. Show the paywall a few days before expiry so
  nobody is surprised mid-streak.
- Keep price, product ID and trial length in config, not in code.
- Comply with App Store guidelines: clear price, clear terms, and easy
  restore purchases.

## Features
1. Onboarding: pick a challenge, pick a difficulty, choose a start date,
   set reminders. Finish in under 60 seconds. No account needed.
2. Daily checklist: one-tap task completion, progress ring for the day, a
   clear "day complete" state, and notes for the day.
3. Difficulty settings: Hard (strict, any miss resets), Medium (a defined
   number of misses allowed or a partial reset), Soft (flexible tasks, no
   reset). Difficulty rules must be data-driven, not hard-coded.
4. Custom day end: the user sets when their "day" ends (e.g. 3:00 AM). All
   streak, reset, reminder and widget logic must use this boundary.
5. Attempt tracking: multiple attempts, attempt number, history of past
   attempts, and a non-shaming restart flow.
6. Progress photos: daily capture or pick, stored as files in the app's
   documents directory with paths in SQLite, plus a timeline and before/after
   comparison view.
7. Reminders: per-task and end-of-day "you're about to miss" reminders,
   respecting the custom day end.
8. Shareable progress:
   - A GitHub-contribution-style heatmap of the 75 days
     (complete, partial, missed, upcoming states)
   - Shareable image cards for milestones (Day 1, 25, 50, 75) and the grid
   - Share photo cards (single and before/after) via the iOS share sheet
9. Widgets: small and medium home screen widgets showing today's checklist
   status, day count and streak grid. Lock screen widget for day count.
10. Apple Health: optional, auto-complete workout tasks from logged workouts
    (with manual override), clear permission explanations. Put it behind a
    provider interface so Garmin or others can be added later. Garmin is out
    of scope for v1.
11. Custom challenge creation (local): users define a name, duration, tasks
    (types: checkbox, counter with target, timer, photo, note), difficulty
    rules and reset behavior. Built-in 75 Hard, 75 Medium and 75 Soft are
    templates running on the same engine as custom challenges.
12. Export and import a challenge as a JSON file via the share sheet, so
    people can send challenges to each other manually.

## Out of scope (do NOT build)
Backend, accounts, sync, group or friend challenges, and a challenge
marketplace. Keep the design clean enough to add them later by:
- Using UUIDs for all primary keys
- Adding createdAt, updatedAt and a nullable deletedAt to every table
- Giving challenge definitions a portable, versioned JSON schema
- Putting data access behind repository interfaces

## Architecture requirements
- A challenge engine that is pure, typed and unit tested: it takes a
  challenge definition, completion logs, the day-end setting and the current
  time, and returns day state, streak, reset events and attempt status.
  All difficulty modes and the custom day end are handled here. Write thorough
  tests for edge cases: timezone changes, DST, day-end crossing midnight,
  backfilling a missed log, app opened after several days, and the device
  clock being changed.
- Challenge definitions are data (JSON schema with a version field), not code.
- Fully offline. No network calls at all except StoreKit.
- Clean separation: engine, data layer (SQLite repositories), services
  (health, notifications, entitlement, share), UI.
- Widgets read from a compact summary written to the App Group, not from the
  full database.

## Design and customization (important)
The design must be very easy to change after generation.
- Centralize all design tokens in a single theme module: semantic colors
  (surface, accent, success, danger, etc.), typography scale, spacing, radii,
  shadows and motion durations.
- Build a small component library on top of the tokens (Button, Card,
  ChecklistItem, ProgressRing, HeatmapGrid, ShareCard, PaywallCard, etc.).
  Screens must use only these components and tokens, with no hard-coded
  colors or sizes.
- Support light and dark mode and at least three swappable theme presets,
  including a bold, high-contrast "hard mode" look.
- Heatmap colors, share-card templates and widget styling all pull from the
  same theme.
- Add THEMING.md explaining how to change the look in minutes.
- Default aesthetic: confident, minimal, high contrast, motivating without
  being cartoonish. Avoid generic templated UI.

## Quality bar
- TypeScript strict, no `any`, ESLint and Prettier configured
- Accessible: VoiceOver labels, dynamic type, sufficient contrast, haptics on
  task completion
- Empty, loading and error states on every screen
- No lorem ipsum or fake data in shipped flows; seed data only in a clearly
  marked dev mode
- Request permissions (notifications, photos, Health) in context with clear
  explanations, never all at launch
- Privacy: everything stays on device unless the user explicitly shares it.
  Provide an accurate privacy summary for the App Store listing.
- Dev-only tools to simulate trial expiry, change the date and reset data,
  disabled in production builds

## Deliverables
1. Full project code, runnable with documented commands
2. README with setup, architecture overview, and how to run on a device
   (including what needs a custom dev build and what needs App Store Connect
   configuration for the in-app purchase)
3. THEMING.md
4. Unit tests for the challenge engine and entitlement logic
5. A list of anything you could not complete or assumed, so nothing is
   silently skipped

## Process
Plan first: output the file structure, SQLite schema, challenge JSON schema
and entitlement state machine. Then implement in order: engine and tests,
data layer, core screens, themes, entitlement and paywall, sharing,
reminders, Health, widgets. Self-review at the end for bugs, edge cases around
day-end logic and the trial boundary, and missing states.

Make no mistakes. 😉
