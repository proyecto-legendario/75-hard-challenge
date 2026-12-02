# User flows

Living doc. One section per flow; keep current with the product. Routes are
Expo Router paths under `src/app/`.

## F1 — First run (`/onboarding`, < 60 s)

1. Pick a challenge (75 Hard preselected) → Continue.
2. Pick a difficulty (template default preselected, marked "Recommended").
3. Pick today or tomorrow, and the day end (midnight preselected).
4. Reminders: "about to miss" and a morning check-in, both on by default.
   Continuing asks iOS for notification permission only if one is on.
5. "Start Day 1" → `/today`. No account, no sign-up.

```mermaid
flowchart LR
  LAUNCH(["First launch"]) --> S1
  subgraph ONB["/onboarding — four steps, under a minute"]
    direction TB
    S1["1 · pick a challenge"] --> S2["2 · pick a difficulty"]
    S2 --> S3["3 · start day + day end"]
    S3 --> S4["4 · reminders"]
  end
  S4 -->|unlocked| TODAY["/today — Day 1"]
  S4 -.trial expired.-> PAYWALL["/paywall (reason: locked)"]
```

## F2 — Daily check-in (`/today`)

1. Header: challenge · attempt number, date, progress ring with day number,
   streak, tasks done, grace days left (when the rules allow misses).
2. Tap tasks to complete them; counters step with − / +; timers start/stop;
   photo opens camera or library; note opens `/note`. Check-ins and the
   note are gated after trial expiry; nothing else on the screen is.
3. When the day passes: "Day N complete" card, with a share button on
   milestone days. Notes for the day save on blur.
4. Trial banner shows days left; inside the last 3 days the paywall opens
   once a day (dismissible). A warning banner appears when the device
   clock moved; a failed attempt shows the restart card instead.

## F3 — Missed day and restart (`/restart`)

1. App opens after a failed closed day (Hard) → Today shows "A day slipped".
2. `/restart`: what was achieved, then options: log the forgotten day
   (`/day/[dayKey]`, backfill), start Day 1 today or tomorrow, or change
   challenge/difficulty (`/challenges`).
3. Starting again archives the attempt as failed; nothing is deleted.

```mermaid
flowchart LR
  OPEN(["Open after a failed day"]) --> TODAY["/today — failure card"]
  TODAY -->|restart| RESTART["/restart (modal)"]
  RESTART -->|backfill| DAY["/day/[dayKey]"]
  RESTART -->|adjust| CHALLENGES["/challenges"]
  RESTART -->|Day 1 today or tomorrow| AGAIN["/today — new attempt"]
  RESTART -.gate: startAttempt.-> PAYWALL["/paywall (reason: locked)"]
```

## F4 — Progress (`/progress`)

Heatmap of the attempt (complete / partial / missed / upcoming, with shapes
as well as colors), stats, milestone and grid share buttons, the last seven
days (each opens `/day/[dayKey]`) and attempt history (`/attempts`).

## F5 — Photos (`/photos`)

Grid grouped by attempt; "Add today's photo"; tap → `/photos/[id]` (share,
delete); "Compare" → `/photos/compare` (pick before/after → share).

## F6 — Share (`/share`)

Preview of the exact card (milestone, grid, photo or compare), then the iOS
share sheet. Nothing leaves the device otherwise.

## F7 — Challenges (`/challenges`)

Built-in and custom lists. Start → `/challenges/start` (difficulty + start
day; warns that the current attempt will be archived). More → export file,
edit (custom) or duplicate (built-in), delete. Create → `/challenges/edit`.
Import → document picker → validated → added.

```mermaid
flowchart LR
  LIB["/challenges"] -->|Start, gate: startAttempt| START["/challenges/start (modal)"]
  LIB -->|create, edit, duplicate, gate: createChallenge| EDIT["/challenges/edit (modal)"]
  START -->|success| TODAY["/today (stack popped)"]
  START -->|active attempt| WARN["Banner: it will be archived"]
  LIB -.locked.-> PAYWALL["/paywall (reason: locked)"]
```

## F8 — Paywall (`/paywall`)

Opened from the trial banner, the once-a-day notice, Settings, or any gated
action. Shows the StoreKit price, a plain one-time-purchase explanation,
Restore, and "Not now". After purchase: thank-you state.

```mermaid
flowchart LR
  BANNER["Trial banner (/today)"]
  NOTICE["Once-a-day notice (root layout)"]
  GATED["A locked action (any screen)"]
  SETTINGSROW["Settings purchase row"]
  BANNER & NOTICE & GATED & SETTINGSROW --> PAYWALL["/paywall (modal)"]
  PAYWALL -->|purchased| DONE["Thank-you, Done"]
  PAYWALL -->|Not now| BACK["Back — everything read stays"]
```

## F9 — Settings (`/settings`)

Purchase status and restore; challenges, history, end attempt; day end,
reminders, Apple Health; appearance (theme, mode, language, haptics);
privacy and purchase terms; developer tools in dev builds only.

## F10 — Backfill a past day (`/day/[dayKey]`)

From Progress (last seven days) or the restart screen, open a closed day,
edit what actually happened, and the engine re-evaluates the attempt.
Never gated.

## F11 — Attempt history (`/attempts`, `/attempts/[id]`)

Read-only list of every attempt (status: active, completed, failed,
abandoned), each opening a detail with range, difficulty, heatmap, stats
and a share-grid button. Always available, trial or not.
