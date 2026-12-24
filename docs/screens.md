# Screens

Living doc. One section per route under `src/app/` (Expo Router). Each
section: purpose, what it presents, gating, navigation, and the use
cases (`docs/use-cases.md`) it serves. Keep current with the product.

Conventions:

- The grid share composer uses `isUnlocked()` (D14) before exporting
  a grid. The preview opens the purchase form when sharing is locked. On iPhone,
  the grid share modal uses screen capture protection before and after unlock.
  If protection cannot start, the composer stays hidden and offers a retry.
- All UI strings go through `t()` / `tp()` / `i18n.localize` (D06); all
  styling through theme tokens (see THEMING.md).
- Modals: `/paywall`, `/restart`, `/note`, `/share`, `/challenges/start`,
  `/challenges/edit`. Headerless: `/`, the tabs, `/onboarding`. Stack
  titles are registered in `src/app/_layout.tsx`.
- The navigation graph below is part of this doc: a route or navigation
  change updates it in the same commit.

## Navigation graph

Every route and its navigation edges. The grid preview can open the
unlock form in `/paywall`. Back navigation is omitted.

```mermaid
flowchart TB
  subgraph S_shell["Shell and onboarding"]
    ROOT["/ (entry redirect)"]
    LAYOUT["Root layout"]
    ONB["/onboarding"]
  end

  subgraph S_tabs["Tab screens"]
    TODAY["/today"]
    PROGRESS["/progress"]
    PHOTOS["/photos"]
    LIBRARY["/library"]
    SETTINGS["/settings"]
  end

  subgraph S_day["Day and attempt"]
    DAY["/day/[dayKey]"]
    NOTE["/note (modal)"]
    RESTART["/restart (modal)"]
    ATTEMPTS["/attempts"]
    ATTEMPT["/attempts/[id]"]
  end

  subgraph S_ch["Challenges"]
    CHALLENGES["/challenges"]
    START["/challenges/start (modal)"]
    EDIT["/challenges/edit (modal)"]
  end

  subgraph S_ph["Photos and sharing"]
    PHOTO["/photos/[id]"]
    COMPARE["/photos/compare"]
    SHARE["/share (modal)"]
  end

  subgraph S_buy["Purchase and settings"]
    PAYWALL["/paywall (modal)"]
    DAYEND["/settings/day-end"]
    REMINDERS["/settings/reminders"]
    HEALTH["/settings/health"]
    APPEARANCE["/settings/appearance"]
    PRIVACY["/settings/privacy"]
    DEV["/dev (dev builds)"]
  end

  ROOT -->|onboarded| TODAY
  ROOT -->|first run| ONB
  ONB -->|done| TODAY

  TODAY -->|finish, milestone, grid| SHARE
  TODAY -->|no attempt or start another| CHALLENGES
  TODAY -->|day slipped| RESTART
  TODAY -->|note task| NOTE

  PROGRESS -->|history| ATTEMPTS
  PROGRESS -->|milestone or grid| SHARE
  PROGRESS -->|last 7 days| DAY

  PHOTOS -->|compare| COMPARE
  PHOTOS -->|thumbnail| PHOTO

  SETTINGS -->|not purchased| PAYWALL
  SETTINGS --> CHALLENGES
  SETTINGS --> ATTEMPTS
  SETTINGS --> DAYEND
  SETTINGS --> REMINDERS
  SETTINGS --> HEALTH
  SETTINGS --> APPEARANCE
  SETTINGS --> PRIVACY
  SETTINGS -->|dev builds| DEV

  DAY -->|note task| NOTE

  RESTART -->|backfill| DAY
  RESTART -->|adjust| CHALLENGES
  RESTART -->|started| TODAY

  ATTEMPTS --> ATTEMPT
  ATTEMPT -->|grid| SHARE

  CHALLENGES -->|start| START
  CHALLENGES -->|create, edit, duplicate| EDIT
  START -->|success| TODAY

  PHOTO -->|share| SHARE
  COMPARE -->|share| SHARE
  SHARE -->|unlock grid sharing| PAYWALL

  DEV -->|after wipe| ROOT
```

## App shell (UC-21)

### `/` — `src/app/index.tsx`

Entry router, no UI: redirects to `/today` after onboarding, `/onboarding`
before it. A build created with `EXPO_PUBLIC_STARTUP_DIAGNOSTICS=1` redirects
directly to `/startup-diagnostics` instead.

### `/startup-diagnostics` — `src/app/startup-diagnostics.tsx`

TestFlight-only startup isolation screen, included only when
`EXPO_PUBLIC_STARTUP_DIAGNOSTICS=1` is set at bundle time. It runs one startup
integration separately or all together (notification handler, reminders, Siri
inbox listeners, StoreKit, widget, and enabled HealthKit) and reports whether
each call returned. The owner completed the individual and combined checks
without a crash. The original startup crash remains unexplained; if a check
crashes, the owner records which check was running in TestFlight feedback.

### Root layout — `src/app/_layout.tsx`

Providers (theme, i18n) and the Stack registry.

- Boot: splash held while loading; a boot error shows a retry state.
- Re-evaluates the day every 30 seconds and on foregrounding (custom day
  end, D11).

### Tabs — `src/app/(tabs)/_layout.tsx`

The bottom bar shows five icons for Today, Progress, Photos, Reading, and
Settings. VoiceOver uses the localized tab names.

## Onboarding

### `/onboarding` — `src/app/onboarding.tsx`

First-run setup, four steps, designed to finish in under a minute.
Serves UC-1, UC-7, UC-14, UC-18.

- Step dots with accessibility labels; back button after step 1;
  continue / begin button with loading state.
- Step 1 challenge: choice cards from the built-in templates (75 Hard
  preselected), with a "custom later" note.
- Step 2 difficulty: choice cards from the challenge's difficulties, the
  default marked "Recommended".
- Step 3 start day and day end: today or tomorrow (long-form dates), and
  a day-end segmented control (midnight, +1h, +2h, +3h offsets).
- Step 4 reminders: choose Basic, Throughout the day, or By activity,
  preview the selected schedule, or skip reminders.
- Success replaces the stack with `/today`.

## Tab screens

### `/today` — `src/app/(tabs)/today.tsx`

The daily check-in and the attempt-state hub. Serves UC-2 – UC-4, UC-9,
UC-11, UC-15, UC-18, UC-20.

- No attempt → empty state offering to pick a challenge.
- Completed attempt → congratulations card (duration), share-finish grid
  button, start-another button.
- Scheduled attempt (starts tomorrow) → "starts in N days" card with a
  start-now button.
- Failed attempt → failure card (day and date) with a restart button,
  plus a clock-warning banner when the device clock moved.
- Active attempt: pull-to-refresh syncs Health when enabled; eyebrow with
  challenge and attempt, the current day and date, and a fan of curves
  with one line per required task; stats for streak and grace misses left; a day-complete card (final day gets its own copy) with a
  milestone share button on milestone days, or a "day ends at" caption;
  the editable checklist with pending tasks above completed tasks. Both groups show
  workouts, reading, diet, other activities, and water in that order. The day
  note supports 2000 chars, saves on blur, and resets its draft per day.
- A `logMaterial` counter task renders as a plain check with no page
  counter or steppers; its detail line lists logged titles. Checking it
  opens a drawer inside the card (chevron toggles it while checked or
  logged) with the reading list: title, link, genre and summary, no
  pages field. Submit shows only on new or edited entries; saved ones
  keep just the trash button. Pages saved earlier (e.g. from `/reading/add`) are kept
  on edit; removing an entry subtracts them from the task's counter.
  Up to 20 entries per task per day; at the limit "+ Add" is replaced by
  a note, and `/reading/add` shows the same note and disables Submit.
- A workout task (`health.kind: workout`) gets the same drawer, opened by
  checking it: the entries logged under that task for the day with their
  total, activity chips, a minutes field and **Add exercise** (day limits
  apply), and "See all" to `/exercise`. Its detail line lists the logged
  activities and minutes. Apple Health workouts that completed the task
  show there too. Today has no standalone exercise section; the Exercise
  tab, the widget and Shortcuts open `/exercise/add`.
- Check-ins, the note and everything else on the screen are free
  (UC-18).
- Out: `/library` ("See all" on reading list), `/share` (grid, milestone),
  `/challenges`, `/restart`; the completed-state grid share is gated
  (UC-20).

### `/progress` — `src/app/(tabs)/progress.tsx`

Attempt progress at a glance. Serves UC-3, UC-6, UC-11.

- No attempt → empty state with a link to attempt history.
- With an attempt: title with eyebrow, slanted day marks with a fill for
  today's task progress, completed and remaining counts, streak, milestone
  buttons (reached primary, upcoming secondary, locked disabled), a
  share-grid button, free attempt insights (Top Exercises with activity icons, top reads with
  total pages when available, then average water), the last seven closed days (rows open `/day/[dayKey]`;
  empty when none), a history row (`/attempts`).
- Milestone share is free; the share-grid button is gated (UC-20).
- Out: `/attempts`, `/day/[dayKey]` (recent days), `/share` (milestone,
  grid).

### `/photos` — `src/app/(tabs)/photos.tsx`

Progress photo timeline, grouped by attempt. Serves UC-10.

- Title row shows a Compare button once two photos exist.
- "Add today's photo" appears when the attempt is active and today is
  open; capturing a new photo is free, like browsing.
- Empty state when no photos; otherwise a 3-column thumbnail grid with
  day labels and accessibility labels.
- Out: `/photos/compare`, `/photos/[id]`.

### `/library` — `src/app/(tabs)/library.tsx`

Reading log across all attempts, grouped by attempt (newest first). Serves
UC-25.

- Lists every logged book with day, date, genre, page count and full summary.
- A separate source-link control opens the book reference via `expo-linking`.
- Empty state when no materials have been logged yet; never gated.

### `/reading/add` — `src/app/reading/add.tsx`

The medium widget and **Log Reading** in Shortcuts open this form for
today's eligible reading task. Choose a task when several allow reading
logs. The form uses the engine-resolved day key. Submitting an entry with
a page count adds those pages to the reading counter.

### `/settings` — `src/app/(tabs)/settings.tsx`

Four list sections: purchase, challenges, day, app. Serves UC-7,
UC-14, UC-15, UC-17 – UC-20.

- Purchase: lifetime-unlock status row (free opens `/paywall`),
  restore with an alert result.
- Challenges: challenges list, attempt history, "end attempt" (only with
  an active attempt; confirmation alert).
- Day: day end, reminders, Apple Health rows with their current values.
- App: appearance, privacy, version footer; a developer tools row in dev
  builds only.

## Day and attempt

### `/day/[dayKey]` — `src/app/day/[dayKey].tsx`

A single day of the active attempt, editable for backfill. Serves UC-8
(and read-only UC-2).

- Header title is the long-form date. Invalid day → empty state.
- Status card: day number, passed / open / not passed, tasks done.
- A backfill banner appears on any past day before today.
- Day checklist in editable mode; note card when a note exists.
- No gate: backfill and viewing are free (UC-18).
- In: from `/progress` (recent days), `/restart` (backfill button).

### `/note` — `src/app/note.tsx` (modal)

Editor for a note task of one day. Serves UC-2.

- Missing task or dayKey → not-found empty state.
- Day name, task title and description (localized), multiline text field
  (2000 chars, autofocus), save button with loading; success pops back.
- No gate: opening and saving are free.

### `/restart` — `src/app/restart.tsx` (modal)

Restart screen after a failed attempt, plain-spoken and forward-looking.
Serves UC-5, UC-8.

- No failed attempt → "nothing to restart" empty state.
- Eyebrow, title, progress copy ("N days done"), a backfill card
  (log the forgotten day → `/day/[dayKey]`), an adjust card (`/challenges`),
  footer buttons to start Day 1 today or tomorrow.
- No gate: restarting is free (UC-18).
- In: from `/today` when a day slipped.

### `/attempts` — `src/app/attempts/index.tsx`

Attempt history. Serves UC-6.

- Empty state when no attempts; otherwise an intro line and one row per
  attempt: number + challenge name, difficulty + start date, status
  (active / completed / failed / abandoned).
- No gate (UC-18). Out: `/attempts/[id]`.

### `/attempts/[id]` — `src/app/attempts/[id].tsx`

One attempt, read-only, always available. Serves UC-6, UC-11.

- Loading and not-found states; runtime header title (attempt number +
  name).
- Range (start date → end date, or "ongoing") and difficulty, the
  attempt overview (heatmap and stats), attempt insights, and a share-grid button →
  `/share?kind=grid`, gated (UC-20).

## Challenges

### `/challenges` — `src/app/challenges/index.tsx`

Challenge library. Serves UC-1, UC-12, UC-13.

- Two sections: built-in templates, and "yours" (empty state when no
  custom challenges).
- One card per challenge: name (localized), a "current" pill when active,
  description, day and task counts, Start and More buttons.
- More opens an action sheet: export (share sheet), edit or duplicate
  (custom / built-in respectively), delete (confirmation).
- Footer: create, import (document picker; validated on read with
  errors surfaced as alerts).
- No gate: starting, creating, editing and importing are free (UC-18).

### `/challenges/start` — `src/app/challenges/start.tsx` (modal)

Start flow. Serves UC-1.

- Missing challenge → not-found empty state.
- Challenge title; when an attempt is active, a banner warns the current
  attempt will be archived.
- Difficulty choice cards when the challenge has more than one; start
  today or tomorrow (long-form dates); start button with loading.
- Success pops the stack to `/today`.

### `/challenges/edit` — `src/app/challenges/edit.tsx` (modal)

Custom challenge editor (new, edit `?id=`, duplicate `?from=`).
Serves UC-12, UC-13.

- Basics: name, description, duration (digits only).
- Tasks: one card per task (title, type segmented control, type-specific
  fields: counter target/step/unit, timer minutes; optional, Health,
  outdoor toggles; delete disabled for the last task); add task,
  disabled at the task limit.
- Rules: hard/medium/soft preset buttons, pass ratio segmented control,
  grace-misses stepper, on-miss choice (restart / rollback / continue)
  with a rollback-days stepper when rollback is chosen.
- Validation failures alert with a list of errors; save button with
  loading; success pops back.
- No gate: editing and saving are free.

## Photos and sharing

### `/photos/[id]` — `src/app/photos/[id].tsx`

One progress photo. Serves UC-10, UC-11.

- Header title is the photo's day; the image keeps its aspect ratio
  (fallback 3:4), with a day label.
- Share (→ `/share` with `kind: 'photo'`) and delete (confirmation
  alert) actions.
- Missing photo or attempt → not-found empty state.
- No gate: photo sharing is free (UC-18).

### `/photos/compare` — `src/app/photos/compare.tsx`

Before/after comparison. Serves UC-10, UC-11.

- Two half-width images labeled before/after with day labels;
  thumbnail selection rows (radio role, accent border on the selected);
  defaults to the first and latest photo.
- Share → `/share` with `kind: 'compare'`.
- Fewer than two photos or a missing pick → empty state.
- No gate: compare sharing is free (UC-18).

### `/share` — `src/app/share.tsx` (modal)

Preview of the exact share card, then the iOS share sheet. Serves UC-11.

- Four card kinds via `kind`: photo, compare, milestone (day 1, finish,
  or milestone headline), and grid (attempt progress and available insights).
- Choose Original, Abstract, Sketch, Doomed, Editorial, Impacto, or
  Nocturno from the horizontal text tabs. Original, Abstract, and Sketch offer
  Classic, black-background Recap, Transparent White, and Transparent Black
  via horizontal swipe. Transparent sheets support alpha or a local photo.
  Original uses slanted day marks in all variants and Ember paper and ink
  in light and dark Classic. Sketch adds Blueberry, Guava, and Mint between
  Recap and Transparent White. Each pairs colored paper with handwritten
  text and contrasting pencil marks. Its transparent
  variants use light or dark ink with contrasting outlines over photos.
- Each poster has one full-color design. Fill, half fills, crosses,
  dots, and outlines distinguish grid states in grayscale. Scroll down for
  customization.
- Use **Customize sheet** to choose available hydration, reading, and workout
  metrics. Workout minutes can be selected by activity. The layout adapts to
  the selection and the grid shows progress without a best-streak row.
  The preview, exported image, and customization controls show Top Exercises
  first, followed by Top Reading, total pages, and average water.
- Scaled preview, privacy note, share button with loading; failure
  alerts; nothing buildable → empty state.
- Locked grid previews open `/paywall` (UC-20). Returning from purchase
  or restore preserves the selected attempt, design, and photo. Milestone
  cards show the milestone and stats with the full timeline reserved for
  the grid card.

## Purchase and settings

### `/paywall` — `src/app/paywall.tsx` (modal)

Grid-share unlock. Serves UC-19, UC-20.

- Opened from the Settings purchase row. The share composer uses the same
  purchase form for locked grid requests.
- Purchased → thank-you state with a done button.
- Otherwise: card with a grid-sharing feature list, StoreKit price
  (loading / unavailable / retry states), buy button (pending and error
  alerts), restore (not-found alert), terms, and "Not now" (back).

### `/settings/day-end` — `src/app/settings/day-end.tsx`

Day-end picker. Serves UC-7.

- One choice row per hour in the allowed range (21:00–06:00), checkmark
  on the current one, with an explanation and a footnote.

### `/settings/reminders` — `src/app/settings/reminders.tsx`

Reminders. Serves UC-14.

- Denied notification permission → warning banner with an
  open-settings action; re-checked on focus.
- Choose a reminder level, edit its schedule, and check how far ahead alerts
  are queued.
- Basic end-of-day reminder toggle; when on, a lead-time picker (30–180
  minutes) and a scheduling-horizon footnote.
- Per-task reminders: a check-in row plus one row per task, with a time
  field when on; task titles localized.

### `/settings/health` — `src/app/settings/health.tsx`

Apple Health. Serves UC-15.

- Explanation card (what it does, how workouts match, manual changes
  win, privacy), a warning banner when HealthKit is unavailable, a
  toggle with the bound-task count, a sync-now button (loading) when on,
  and an open-settings action.

### `/settings/appearance` — `src/app/settings/appearance.tsx`

Look and language. Serves UC-17.

- One choice card per theme preset with a heat-map color preview.
- Light/dark/system segmented control; language (system, English,
  Español — endonyms, intentionally untranslated); haptics toggle.

### `/settings/privacy` — `src/app/settings/privacy.tsx`

Privacy promises and purchase terms, as plain cards. Serves UC-22.

### `/dev` — `src/app/dev.tsx`

Developer tools, dev builds only. Serves UC-23.

- In dev builds only: shift the app clock, seed demo history, wipe all
  data. In production builds the
  settings row is hidden, the route shows a locked empty state, and every
  action no-ops (`DEV_TOOLS_ENABLED = __DEV__` in `src/services/clock.ts`).
- Warning card, clock section (simulated time, app state, offset
  buttons), data section (seed
  demo history, wipe all data with a confirmation alert; wiping returns
  to `/`).

### `/exercise` and `/exercise/add`

The Exercise tab shows activity rows grouped by logical day, including source,
duration, and total daily minutes. The manual form is accessible from Today,
Exercise, the medium widget, and **Log Workout** in Shortcuts. It includes an
activity dropdown, minutes, a day picker and, when the day belongs to the
current attempt and the challenge has workout tasks, a **Task** dropdown (each
workout task plus No task). The task defaults from the activity: outdoor
activities (walking, running, hiking, cycling) go to the first empty outdoor
workout task, others to the first empty task without an outdoor rule, then to
any empty task, else No task. Editing a manual entry can move it to another
task. Imported workout details offer a local hide action.

Today logs exercise only inside each workout task's drawer; there is no
standalone exercise section on Today. Progress displays up to three exercise icons for the attempt. Grid share
sheets can include workout minutes for each selected activity.

### `/check-in`

The review opens when the native check-in inbox has a request. It shows the
logical day, compatible tasks, an editable counter amount when applicable,
and a preview of the change. Save rechecks the active attempt, day, and
reviewed value. Cancel discards the request.

## Home Screen widgets

The small widget shows the current day, required task marks, and the task
completion count. The medium widget shows the current day and four weeks of
slanted day marks alongside pending tasks and reading and workout shortcuts.
