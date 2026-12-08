# Screens

Living doc. One section per route under `src/app/` (Expo Router). Each
section: purpose, what it presents, trial gating, navigation, and the use
cases (`docs/use-cases.md`) it serves. Keep current with the product.

Conventions:

- Trial gating goes only through `useGate()` / `useUnlocked()` →
  `isUnlocked()` (D12). Screens that gate say so; screens without a gate
  never lock. `/paywall` is the gate's target, never the gate itself.
- All UI strings go through `t()` / `tp()` / `i18n.localize` (D06); all
  styling through theme tokens (see THEMING.md).
- Modals: `/paywall`, `/restart`, `/note`, `/share`, `/challenges/start`,
  `/challenges/edit`. Headerless: `/`, the tabs, `/onboarding`. Stack
  titles are registered in `src/app/_layout.tsx`.
- The navigation graph below is part of this doc: a route or navigation
  change updates it in the same commit.

## Navigation graph

Every route and its navigation edges. Solid arrows are normal pushes;
dashed arrows are gated actions that land on `/paywall` when locked
(`useGate` → `isUnlocked()`, D12). Back navigation (`router.back()`) is
not drawn.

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
  LAYOUT -->|trial notice| PAYWALL
  ONB -->|start locked| PAYWALL
  ONB -->|done| TODAY

  TODAY -->|finish, milestone, grid| SHARE
  TODAY -->|no attempt or start another| CHALLENGES
  TODAY -->|trial banner| PAYWALL
  TODAY -->|day slipped| RESTART
  TODAY -->|note task| NOTE
  TODAY -.gate: startAttempt.-> PAYWALL

  PROGRESS -->|history| ATTEMPTS
  PROGRESS -->|milestone or grid| SHARE
  PROGRESS -->|last 7 days| DAY

  PHOTOS -->|compare| COMPARE
  PHOTOS -->|thumbnail| PHOTO
  PHOTOS -.gate: checkIn.-> PAYWALL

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
  RESTART -.gate: startAttempt.-> PAYWALL

  ATTEMPTS --> ATTEMPT
  ATTEMPT -->|grid| SHARE

  CHALLENGES -->|start| START
  CHALLENGES -->|create, edit, duplicate| EDIT
  CHALLENGES -.gates: start, create, import.-> PAYWALL
  START -->|success| TODAY

  PHOTO -->|share| SHARE
  COMPARE -->|share| SHARE

  DEV -->|after wipe| ROOT
```

## App shell (UC-21)

### `/` — `src/app/index.tsx`

Entry router, no UI: redirects to `/today` after onboarding, `/onboarding`
before it.

### Root layout — `src/app/_layout.tsx`

Providers (theme, i18n) and the Stack registry.

- Boot: splash held while loading; a boot error shows a retry state.
- Re-evaluates the day every 30 seconds and on foregrounding (custom day
  end, D11).
- Once per logical day in the last 3 trial days, offers the paywall
  (reason `notice`) after acknowledgment; always dismissible.

### Tabs — `src/app/(tabs)/_layout.tsx`

Bottom bar with five tabs: today, progress, photos, library (Reading), settings.

## Onboarding

### `/onboarding` — `src/app/onboarding.tsx`

First-run setup, four steps, designed to finish in under a minute.
Serves UC-1, UC-7, UC-14, UC-18.

- Step dots with accessibility labels; back button after step 1;
  continue / begin button with loading state; a trial-days footnote.
- Step 1 challenge: choice cards from the built-in templates (75 Hard
  preselected), with a "custom later" note.
- Step 2 difficulty: choice cards from the challenge's difficulties, the
  default marked "Recommended".
- Step 3 start day and day end: today or tomorrow (long-form dates), and
  a day-end segmented control (midnight, +1h, +2h, +3h offsets).
- Step 4 reminders: end-of-day and morning check-in toggles, both on by
  default; the morning time field appears when on; a permission note.
- A locked start redirects to `/paywall` (reason `locked`); success
  replaces the stack with `/today`.

## Tab screens

### `/today` — `src/app/(tabs)/today.tsx`

The daily check-in and the attempt-state hub. Serves UC-2 – UC-4, UC-9,
UC-11, UC-15, UC-18, UC-20.

- No attempt → empty state offering to pick a challenge.
- Completed attempt → congratulations card (duration), share-finish grid
  button, start-another button.
- Scheduled attempt (starts tomorrow) → "starts in N days" card with a
  start-now button, gated (`startAttempt`).
- Failed attempt → failure card (day and date) with a restart button,
  plus a clock-warning banner when the device clock moved.
- Active attempt: pull-to-refresh syncs Health when enabled; eyebrow with
  challenge · attempt number; progress ring with the day number (green
  when the day is done); stats for streak, tasks done, grace misses
  left; a day-complete card (final day gets its own copy) with a
  milestone share button on milestone days, or a "day ends at" caption;
  the day checklist (editable); the day note (2000 chars, saved on
  blur, draft reset per day).
- Check-ins and the note are gated (`checkIn`); the trial banner shows
  days left (or the expired state) with an unlock button.
- Out: `/library` ("See all" on reading list), `/share` (grid, milestone),
  `/challenges`, `/restart`, `/paywall`.

### `/progress` — `src/app/(tabs)/progress.tsx`

Attempt progress at a glance. Serves UC-3, UC-6, UC-11.

- No attempt → empty state with a link to attempt history.
- With an attempt: title with eyebrow, attempt overview, milestone
  buttons (reached primary, upcoming secondary, locked disabled), a
  share-grid button, the last seven closed days (rows open `/day/[dayKey]`;
  empty when none), a history row (`/attempts`).
- No gate: sharing and history stay available after trial expiry.
- Out: `/attempts`, `/day/[dayKey]` (recent days), `/share` (milestone,
  grid).

### `/photos` — `src/app/(tabs)/photos.tsx`

Progress photo timeline, grouped by attempt. Serves UC-10.

- Title row shows a Compare button once two photos exist.
- "Add today's photo" appears when the attempt is active and today is
  open; it is gated (`checkIn`) — capturing a new photo needs the unlock,
  browsing does not.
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

Widget destination for adding a book to today's eligible task. Selects a task
when several tasks opt in, uses the engine-resolved day key and existing
check-in gate, and never changes task progress.

### `/settings` — `src/app/(tabs)/settings.tsx`

Four list sections: purchase, challenges, day, app. Serves UC-7,
UC-14, UC-15, UC-17 – UC-20.

- Purchase: lifetime-unlock status row (unpurchased opens `/paywall`
  with reason `settings`), restore with an alert result.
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
- No gate: backfill and viewing never lock (UC-20).
- In: from `/progress` (recent days), `/restart` (backfill button).

### `/note` — `src/app/note.tsx` (modal)

Editor for a note task of one day. Serves UC-2.

- Missing task or dayKey → not-found empty state.
- Day name, task title and description (localized), multiline text field
  (2000 chars, autofocus), save button with loading; success pops back.
- No gate of its own: the checklist action that opens it is the gate.

### `/restart` — `src/app/restart.tsx` (modal)

Restart screen after a failed attempt, plain-spoken and forward-looking.
Serves UC-5, UC-8.

- No failed attempt → "nothing to restart" empty state.
- Eyebrow, title, progress copy ("N days done"), a backfill card
  (log the forgotten day → `/day/[dayKey]`), an adjust card (`/challenges`),
  footer buttons to start Day 1 today or tomorrow.
- Starting a new attempt is gated (`startAttempt`).
- In: from `/today` when a day slipped.

### `/attempts` — `src/app/attempts/index.tsx`

Attempt history. Serves UC-6.

- Empty state when no attempts; otherwise an intro line and one row per
  attempt: number + challenge name, difficulty + start date, status
  (active / completed / failed / abandoned).
- No gate (UC-20). Out: `/attempts/[id]`.

### `/attempts/[id]` — `src/app/attempts/[id].tsx`

One attempt, read-only, always available. Serves UC-6, UC-11.

- Loading and not-found states; runtime header title (attempt number +
  name).
- Range (start date → end date, or "ongoing") and difficulty, the
  attempt overview (heatmap and stats), and a share-grid button →
  `/share?kind=grid`.

## Challenges

### `/challenges` — `src/app/challenges/index.tsx`

Challenge library. Serves UC-1, UC-12, UC-13, UC-20.

- Two sections: built-in templates, and "yours" (empty state when no
  custom challenges).
- One card per challenge: name (localized), a "current" pill when active,
  description, day and task counts, Start and More buttons.
- More opens an action sheet: export (share sheet), edit or duplicate
  (custom / built-in respectively), delete (confirmation).
- Footer: create, import (document picker; validated on read with
  errors surfaced as alerts).
- Gates: start (`startAttempt`), create/edit/duplicate (`createChallenge`),
  import (`importChallenge`); locked actions open `/paywall` with
  reason `locked`.

### `/challenges/start` — `src/app/challenges/start.tsx` (modal)

Start flow. Serves UC-1.

- Missing challenge → not-found empty state.
- Challenge title; when an attempt is active, a banner warns the current
  attempt will be archived.
- Difficulty choice cards when the challenge has more than one; start
  today or tomorrow (long-form dates); start button with loading.
- Gate is upstream (`startAttempt` on `/challenges`); success pops the
  stack to `/today`.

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
- Gate is upstream (`createChallenge`).

## Photos and sharing

### `/photos/[id]` — `src/app/photos/[id].tsx`

One progress photo. Serves UC-10, UC-11.

- Header title is the photo's day; the image keeps its aspect ratio
  (fallback 3:4), with a day label.
- Share (→ `/share` with `kind: 'photo'`) and delete (confirmation
  alert) actions.
- Missing photo or attempt → not-found empty state.
- No gate (UC-20).

### `/photos/compare` — `src/app/photos/compare.tsx`

Before/after comparison. Serves UC-10, UC-11.

- Two half-width images labeled before/after with day labels;
  thumbnail selection rows (radio role, accent border on the selected);
  defaults to the first and latest photo.
- Share → `/share` with `kind: 'compare'`.
- Fewer than two photos or a missing pick → empty state.
- No gate (UC-20).

### `/share` — `src/app/share.tsx` (modal)

Preview of the exact share card, then the iOS share sheet. Serves UC-11.

- Four card kinds via `kind`: photo, compare, milestone (day 1, finish,
  or milestone headline), grid (progress with days done and best
  streak).
- Scaled preview, privacy note, share button with loading; failure
  alerts; nothing buildable → empty state.
- No gate (UC-20): sharing never locks.

## Purchase and settings

### `/paywall` — `src/app/paywall.tsx` (modal)

Trial and unlock. Serves UC-18 – UC-20.

- A `reason` param tunes the headline: `notice` (the once-a-day notice),
  `banner` (trial banner on today), `locked` (a gated action), `settings`.
- Purchased → thank-you state with a done button.
- Otherwise: card with feature list, StoreKit price (loading /
  unavailable / retry states), buy button (pending and error alerts),
  restore (not-found alert), terms, a "your data stays" note with the
  trial length, and "Not now" (back).

### `/settings/day-end` — `src/app/settings/day-end.tsx`

Day-end picker. Serves UC-7.

- One choice row per hour in the allowed range (21:00–06:00), checkmark
  on the current one, with an explanation and a footnote.

### `/settings/reminders` — `src/app/settings/reminders.tsx`

Reminders. Serves UC-14.

- Denied notification permission → warning banner with an
  open-settings action; re-checked on focus.
- End-of-day reminder toggle; when on, a lead-time picker (30–180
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

- In dev builds only: shift the app clock, simulate trial expiry, restart
  the trial, seed demo history, wipe all data. In production builds the
  settings row is hidden, the route shows a locked empty state, and every
  action no-ops (`DEV_TOOLS_ENABLED = __DEV__` in `src/services/clock.ts`).
- Warning card, clock section (simulated time, app state, offset
  buttons), trial section (expire / reset trial), data section (seed
  demo history, wipe all data with a confirmation alert; wiping returns
  to `/`).
