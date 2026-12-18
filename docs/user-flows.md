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
  S4 -->|always| TODAY["/today — Day 1"]
```

## F2 — Daily check-in (`/today`)

1. See the challenge, attempt number, current day, and date. Curved lines
   track required tasks and pending tasks appear above completed tasks.
2. Tap tasks to complete them; counters step with − / +; timers start/stop;
   photo opens camera or library; note opens `/note`. Tasks with
   `logMaterial: true` show as a plain check (no page counter); checking one
   opens its reading log inside the task card. Workout tasks (bound to Apple
   Health workouts) work the same way with an exercise log.
   Everything on the screen is free.
3. When the day passes: "Day N complete" card, with a share button on
   milestone days. Notes for the day save on blur.
4. A warning banner appears when the device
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
```

## F4 — Progress (`/progress`)

Slanted marks show the attempt's day statuses and today's task completion.
Progress also shows counts, stats, milestone and grid share buttons, the last seven
days (each opens `/day/[dayKey]`) and attempt history (`/attempts`).
Progress and attempt detail show the top three logged reading categories,
average water per day with a water entry, and total pages below the category
list when both are available.

## F5 — Photos (`/photos`)

Grid grouped by attempt; "Add today's photo"; tap → `/photos/[id]` (share,
delete); "Compare" → `/photos/compare` (pick before/after → share).

## F6 — Share (`/share`)

Preview the card (milestone, grid, photo or compare), then open the iOS
share sheet. Grid sharing offers Classic, black-background Recap, and two
transparent designs with white or black text. Both export a transparent
portrait PNG or a composite with a photo chosen on the device. Swipe the
preview to change designs and tap Share to export the current card. Original
uses the same slanted marks in its preview and exported PNG.

## F7 — Challenges (`/challenges`)

Built-in and custom lists. Start → `/challenges/start` (difficulty + start
day; warns that the current attempt will be archived). More → export file,
edit (custom) or duplicate (built-in), delete. Create → `/challenges/edit`.
Import → document picker → validated → added.

```mermaid
flowchart LR
  LIB["/challenges"] -->|Start| START["/challenges/start (modal)"]
  LIB -->|create, edit, duplicate| EDIT["/challenges/edit (modal)"]
  START -->|success| TODAY["/today (stack popped)"]
  START -->|active attempt| WARN["Banner: it will be archived"]
```

## F8 — Paywall (`/paywall`)

Free users can choose a design in the grid composer. The unlock button
opens the purchase form. Return from the form to the selected attempt,
design, and photo, then tap Share once unlocked. Settings can also open
the paywall.

```mermaid
flowchart LR
  PREVIEW["Grid preview and design picker"] -->|Unlock grid sharing| FORM["/paywall"]
  FORM -->|Purchase or restore| READY["Same preview with Share enabled"]
  FORM -->|Cancel| PREVIEW
  SETTINGSROW["Settings purchase row"] --> PAYWALL["/paywall"]
  PAYWALL -->|Purchase or restore| DONE["Thank-you, Done"]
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
and a share-grid button (gated for free users). Always available.

## F12 — Log what you read (inline under reading task)

1. Checking a `logMaterial` task completes it and opens a drawer inside
   the task card with the reading log (starting with one blank entry when
   empty). Skipping the log is fine: the task stays checked. Unchecking
   closes the drawer. The chevron on the card opens or closes the drawer
   while the task is checked or has entries; the row lists logged titles.
2. Enter a book title and optional link, genre, and summary (no pages field). Draft
   fields stay local until Submit, which disappears once the entry is
   saved (the trash button remains) and comes back if a saved entry is
   edited. Tapping `+ Add` appends another blank
   entry on demand, up to 20 entries per task per day; at the limit the
   button gives way to a note saying so. "See all" opens `/library`.
3. Invalid links or submitted entries without a title show an inline
   hint/error and are not saved. Saved entries can be opened in Safari or
   removed with confirmation.
4. Pages are entered only in `/reading/add` (widget and Shortcuts) and
   add to the task's counter; editing an entry here keeps its pages, and
   removing one subtracts them.

## F13 — Reading log (`/library`)

1. Open the Reading tab (or tap "See all" in the inline list) to browse
   books grouped by attempt (newest first) with day, date, genre, pages and
   full summary.
2. Use the separate source-link control to open a book reference in Safari.
   Everything is free.

## F14 — Add a book from the widget

1. Tap "Add reading material" in the medium widget to open Hardline's new
   entry screen. Other widget families keep their Today shortcut.
2. If several tasks allow material logging, choose one. Enter book details
   and Submit; the app uses the current engine-resolved day and normal save
   rules. The entry's pages add to the task's counter, like an in-app
   save.
3. If no active editable day or no eligible task,
   show the reason and do not save.

## F15 — Log and review exercise

Check a workout task in Today (or open its chevron) to open its exercise
drawer inside the task card. Pick an activity chip, enter minutes and tap Add
exercise; the entry is saved under that task for the day and listed in the
drawer with the task's total, and the row's detail line names the logged
activities. Tap a listed entry to edit or delete it. A day holds at most 50
activities and 18 hours of exercise across all tasks; the drawer says how many
minutes are left. Today has no other exercise section: the Exercise tab, the
widget and Shortcuts open the full form with an activity, minutes, a day and,
on days of the current attempt with workout tasks, a **Task** field. It
defaults to the first workout task with nothing logged that day whose outdoor
rule fits the activity (walking, running, hiking and cycling go to the outdoor
task), else any empty workout task, else No task; the user can pick another,
also when editing. Apple Health workouts that check off a task appear in that
task's drawer. See all opens Exercise history, where each day shows its total
minutes. Tap a row to edit a manual entry or view and hide an Apple Health
workout.

Connect Apple Health in Settings to import workout samples. Refresh recent
entries from Today or use Refresh Apple Health in Exercise to check history.
The medium widget's exercise shortcut opens the manual form on today's logical
day. Progress and its grid export rank the same activity types by minutes.

## F16 — Review a check-in from Shortcuts

Run the Hardline check-in action with a task name and change. Hardline opens
a review showing the logical day and the current and proposed values. Choose
the intended task or correct the amount, then save to return to Today. Cancel
to discard the request.

## F17 — Check progress or open an entry form from Shortcuts

Run **Check Progress** to receive a short response in the system interface.
The intent reads the App Group summary and checks its expiry against the end
instant calculated by Hardline. With a current summary, it reports task counts
for the active day or says that there is no active day. When the summary needs
refreshing, it asks the user to open Hardline.

Run **Log Reading** or **Log Workout** to bring Hardline to the foreground.
The native module holds the last requested form. Once setup, store hydration,
and navigation are ready, the Expo scene takes the destination and opens
`/reading/add` or `/exercise/add`. The user completes and saves the form.

## F18 — Back up and restore all data

1. Settings → Data → **Back up data** builds
   `hardline-backup-YYYY-MM-DD.zip` (database snapshot plus photos) and
   opens the share sheet. Save it to Files or iCloud Drive, or AirDrop it.
   The row then shows the last backup date.
2. On a new install, onboarding's first step offers **Restore from a
   backup**; an existing install uses Settings → Data → **Restore from
   backup**. Pick the file in the document picker.
3. Hardline validates the file before changing anything. A damaged file, a
   file from a newer version of Hardline or an oversized file shows a
   message and stops.
4. A confirmation names the backup date and its attempts, logged tasks and
   photos, and warns that all current data is replaced. **Replace** swaps
   the data in one transaction; on failure nothing changes.
5. After a restore, Apple Health is off (this install has no permission
   yet), reminders and the widget are rebuilt, and onboarding is skipped.
6. If the user has not backed up in 30 days, a reminder at 10:00 suggests a
   backup; tapping it opens Settings. Turn it off in Settings → Reminders.
