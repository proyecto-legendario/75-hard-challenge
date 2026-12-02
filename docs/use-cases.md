# Use cases

Living doc. One section per use case; keep current with the product.

Hardline is a fully local iPhone app (D08, D10). The built-in 75 Hard
template is the standard program: strict diet (no cheat meals, no alcohol),
two 45-minute workouts (one outdoors), one gallon of water, ten pages of
nonfiction, one progress photo. Difficulty rules are data (D09); the day
ends at a user-chosen time (D11).

## Attempt lifecycle

- **UC-1 Start an attempt** — Pick a challenge (75 Hard, 75 Medium, 75 Soft
  or a custom one), a difficulty and a start day (today or tomorrow). One
  active attempt at a time; starting another archives the current one.
- **UC-2 Daily check-in** — Tick off today's tasks. Checkbox and counter
  tasks complete in one tap; counters also step with − / +; timers run in
  the app; photo tasks open camera/library; note tasks open an editor.
- **UC-3 Day complete** — When a day meets its rule (all required tasks for
  Hard/Medium, 80 % for Soft) it shows as complete, with haptics.
- **UC-4 Missed day** — When a closed day fails, the rules decide: spend a
  grace miss, roll back N days, note it and continue, or restart (Hard).
- **UC-5 Restart (non-shaming)** — A failed Hard attempt shows what was
  achieved, offers to backfill a forgotten log, to start Day 1 today or
  tomorrow, or to change challenge/difficulty. Attempts are never deleted.
- **UC-6 Attempt history** — Every attempt with number, challenge,
  difficulty, dates, heatmap and stats. Read-only, always available.

## Days and time

- **UC-7 Custom day end** — The day can end between 21:00 and 06:00. Streaks,
  resets, reminders, widgets and the trial end all follow it.
- **UC-8 Backfill** — Any closed day of the active attempt can be edited to
  record what was actually done (forgot to log). The engine re-evaluates.
- **UC-9 Clock or timezone change** — Logs keep the day they were written
  on; logs from a clock set ahead are ignored until that day arrives; a
  banner explains it.

## Photos and sharing

- **UC-10 Progress photo** — Capture or pick; stored on device, EXIF/GPS
  stripped. Timeline per attempt; before/after comparison.
- **UC-11 Share** — Milestone cards (Day 1, 25, 50, 75), the progress grid,
  a single photo or a before/after pair, rendered to PNG for the share sheet.

## Customisation

- **UC-12 Custom challenge** — Name, duration, up to 12 tasks (checkbox,
  counter, timer, photo, note), optional tasks, Apple Health binding, and
  rules (pass ratio, grace misses, restart/rollback/continue).
- **UC-13 Export / import** — Send a challenge as a versioned JSON file
  through the share sheet; import one from Files.
- **UC-14 Reminders** — Daily check-in, per-task times, and an "about to
  miss" reminder before the day ends, only when tasks remain.
- **UC-15 Apple Health** — Optional; logged workouts tick workout tasks.
  Manual changes always win.
- **UC-16 Widgets** — Home screen (small, medium) and lock screen (circular,
  rectangular, inline) show day count, today's progress and the grid.
- **UC-17 Appearance and language** — Three theme presets, light/dark/system,
  English or Spanish.

## Purchase

- **UC-18 Trial** — Everything is free for 10 days (config) from first launch;
  the trial survives reinstalls (Keychain) and ends at a day boundary.
- **UC-19 Unlock** — One non-consumable purchase; restore on any device.
- **UC-20 Expired trial** — History, photos, progress, sharing and export
  stay available; new check-ins and new challenges need the unlock.

## Shell, privacy and tools

- **UC-21 App shell** — The root layout boots with a held splash (retry
  on failure), re-evaluates the day every 30 seconds and on foreground
  (D11), registers all screens and modals, and offers the paywall once
  per logical day in the last 3 trial days (dismissible). `/` routes to
  onboarding or today.
- **UC-22 Privacy and terms** — Settings → Privacy shows the on-device
  promises and the purchase terms as plain cards.
- **UC-23 Developer tools** — In dev builds only: shift the app clock,
  simulate trial expiry, restart the trial, seed demo history, wipe all
  data. In production builds the settings row is hidden, the route shows
  a locked empty state, and every action no-ops.
