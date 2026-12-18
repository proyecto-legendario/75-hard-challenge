# Use cases

Living doc. One section per use case; keep current with the product.

Hardline is a fully local iPhone app (D08, D10). The built-in 75 Hard
template is the standard program: strict diet (no cheat meals, no alcohol),
two 45-minute workouts (one outdoors), one gallon of water, ten pages of
nonfiction, one progress photo. Difficulty rules are data (D09); the day
ends at a user-chosen time (D11).

## Coverage map

Which use case each screen serves. UC-16 is the home screen widget (not a
route); UC-20 spans every share entry, so only its visible homes are drawn.

```mermaid
flowchart LR
  subgraph S_screens["Screens"]
    ONB["/onboarding"]
    TODAY["/today"]
    PROGRESS["/progress"]
    PHOTOS["/photos"]
    SETTINGS["/settings"]
    DAY["/day/[dayKey]"]
    NOTE["/note"]
    RESTART["/restart"]
    ATTEMPTS["/attempts"]
    ATTEMPT["/attempts/[id]"]
    CHALLENGES["/challenges"]
    START["/challenges/start"]
    EDIT["/challenges/edit"]
    PHOTO["/photos/[id]"]
    COMPARE["/photos/compare"]
    SHARE["/share"]
    PAYWALL["/paywall"]
    DAYEND["/settings/day-end"]
    REMINDERS["/settings/reminders"]
    HEALTH["/settings/health"]
    APPEARANCE["/settings/appearance"]
    PRIVACY["/settings/privacy"]
    DEV["/dev"]
    ROOT["/"]
    LAYOUT["Root layout"]
    WIDGET["Home screen widget"]
  end

  subgraph S_life["Attempt lifecycle"]
    UC1["UC-1 Start an attempt"]
    UC2["UC-2 Daily check-in"]
    UC3["UC-3 Day complete"]
    UC4["UC-4 Missed day"]
    UC5["UC-5 Restart"]
    UC6["UC-6 Attempt history"]
  end

  subgraph S_time["Days and time"]
    UC7["UC-7 Custom day end"]
    UC8["UC-8 Backfill"]
    UC9["UC-9 Clock or timezone change"]
  end

  subgraph S_media["Photos, reading and sharing"]
    UC10["UC-10 Progress photo"]
    UC11["UC-11 Share"]
    UC24["UC-24 Log what you read"]
    UC25["UC-25 Reading log"]
  end

  subgraph S_custom["Customisation"]
    UC12["UC-12 Custom challenge"]
    UC13["UC-13 Export / import"]
    UC14["UC-14 Reminders"]
    UC15["UC-15 Apple Health"]
    UC16["UC-16 Widgets"]
    UC17["UC-17 Appearance and language"]
    UC26["UC-26 Back up and restore"]
  end

  subgraph S_buy["Purchase"]
    UC18["UC-18 Free core"]
    UC19["UC-19 Unlock"]
    UC20["UC-20 Share gate"]
  end

  subgraph S_shell["Shell, privacy and tools"]
    UC21["UC-21 App shell"]
    UC22["UC-22 Privacy and terms"]
    UC23["UC-23 Developer tools"]
  end

  UC1 --> ONB & CHALLENGES & START
  UC2 --> TODAY & DAY & NOTE
  UC3 --> TODAY & PROGRESS
  UC24 --> TODAY & DAY
  UC25 --> LIBRARY
  UC4 --> TODAY
  UC5 --> RESTART
  UC6 --> PROGRESS & ATTEMPTS & ATTEMPT
  UC7 --> ONB & SETTINGS & DAYEND
  UC8 --> DAY & RESTART
  UC9 --> TODAY
  UC10 --> PHOTOS & PHOTO & COMPARE
  UC11 --> SHARE & TODAY & PROGRESS & ATTEMPT & PHOTO & COMPARE
  UC12 --> CHALLENGES & EDIT
  UC13 --> CHALLENGES & EDIT
  UC14 --> ONB & SETTINGS & REMINDERS
  UC15 --> TODAY & SETTINGS & HEALTH
  UC16 --> WIDGET
  UC17 --> SETTINGS & APPEARANCE
  UC26 --> SETTINGS & ONB & REMINDERS
  UC18 --> ONB & TODAY & PAYWALL
  UC19 --> PAYWALL & SETTINGS
  UC20 --> TODAY & PAYWALL & CHALLENGES
  UC21 --> ROOT & LAYOUT
  UC22 --> PRIVACY
  UC23 --> DEV & SETTINGS
```

## Attempt lifecycle

- **UC-1 Start an attempt** — Pick a challenge (75 Hard, 75 Medium, 75 Soft
  or a custom one), a difficulty and a start day (today or tomorrow). One
  active attempt at a time; starting another archives the current one.
- **UC-2 Daily check-in** — Tick off today's tasks. Required tasks appear as
  curved lines. Pending tasks appear above completed tasks. Checkbox and counter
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

- **UC-24 Log what you read** — Under any task with `logMaterial: true`,
  once it has progress today, record books (title, optional source link,
  pages, genre and summary). Pages feed the task's counter: creating an
  entry adds its pages, editing applies the difference, removing
  subtracts; reaching the task's target completes the task, and entries
  without a page count change nothing.
- **UC-25 Reading log** — Browse books grouped by attempt on the Reading tab
  (`/library`), read summaries and open source links in Safari.

## Days and time

- **UC-7 Custom day end** — The day can end between 21:00 and 06:00. Streaks,
  resets, reminders and widgets all follow it.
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
  Grid designs include Classic, black-background Recap, and transparent
  variants with white or black text and an optional local photo. Original
  uses slanted day marks in every variant.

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
- **UC-16 Widgets** — The small Home Screen widget shows day and task progress.
  The medium shows four weeks of day marks, pending tasks, and shortcuts to
  log reading and workouts. Lock Screen families show compact day progress.
- **UC-26 Back up and restore** — Settings → Data saves every challenge,
  attempt, log, note, reading and exercise entry, and photo as one ZIP file
  through the share sheet. Restore from Settings, or from onboarding after a
  reinstall, replaces all data after a confirmation. A monthly reminder
  nudges users who have not backed up in 30 days.
- **UC-17 Appearance and language** — Three theme presets, light/dark/system,
  English or Spanish.

## Purchase

- **UC-18 Free core** — Every feature is free forever: tracking, history,
  photos, widgets, export. No trial, no countdown.
- **UC-19 Unlock** — One non-consumable purchase; restore on any device.
  It gates only sharing the progress grid to social media.
- **UC-20 Share gate** — Today, Progress, and attempt details all open the
  same grid composer. Free users can preview the selected attempt and use
  “Unlock grid sharing” to purchase or restore before exporting. Photo and milestone cards
  are free. Grid cards include the full timeline, with optional hydration,
  reading, and workout metrics selected in the composer. Reading and hydration insights are free on Progress and attempt
  history detail.

## Shell, privacy and tools

- **UC-21 App shell** — The root layout boots with a held splash (retry
  on failure), re-evaluates the day every 30 seconds and on foreground
  (D11) and registers all screens and modals. `/` routes to
  onboarding or today.
- **UC-22 Privacy and terms** — Settings → Privacy shows the on-device
  promises and the purchase terms as plain cards.
- **UC-23 Developer tools** — In dev builds only: shift the app clock,
  seed demo history, wipe all
  data. In production builds the settings row is hidden, the route shows
  a locked empty state, and every action no-ops.

## Track exercise

Log exercise manually or connect Apple Health. Review each activity and the total
minutes per logical day in Exercise. Progress ranks activity types by duration
across the displayed attempt. Manual exercise entries are independent of the
challenge checklist.

## Review a daily check-in

Use the Hardline action in Apple Shortcuts to set a checkbox or change a
counter for the active challenge. Review the matched task and proposed value
in Hardline, then save or cancel.

## Check progress or start a log from App Shortcuts

- **Check Progress** gives the current challenge day and required task
  counts from the shared summary. It requires the device to be unlocked
  and asks the user to open Hardline when that summary needs refreshing.
- **Log Reading** opens the add-reading form. The active attempt and
  eligible reading tasks are resolved in Hardline.
- **Log Workout** opens the manual exercise form with the current logical
  day selected. Saving follows the same flow as a manual entry from Today.
