---
plan: 020-focused-app-intents
status: done
---

# Plan 020 — Focused App Intents

Hardline already ships a guided Siri check-in and widget links for logging
reading and exercise. Add three standalone actions that cover a common status
question and two focused entry flows. Follow the Build iOS Apps App Intents
workflow and keep challenge rules and record writes in the Expo app.

## First release

| App Intent             | App Shortcut title | Example Siri phrase           | SF Symbol          | Result                                                                                           |
| ---------------------- | ------------------ | ----------------------------- | ------------------ | ------------------------------------------------------------------------------------------------ |
| Check Today's Progress | Check Progress     | Check my progress in Hardline | `chart.bar.fill`   | Report the current day number and the count of completed required tasks without showing the app. |
| Open Reading Log Entry | Log Reading        | Log reading in Hardline       | `book.closed.fill` | Open the add-reading form for the current logical day.                                           |
| Open Workout Log Entry | Log Workout        | Log a workout in Hardline     | `dumbbell.fill`    | Open the add-exercise form.                                                                      |

Provide English and Spanish shortcut metadata and progress responses. Preserve
the existing Review Daily Check-in shortcut and its confirmation flow.

The active challenge, its tasks, and reading and exercise records are the
relevant domain objects. This release needs zero new `AppEntity` types. Today
already identifies one active attempt, each form has a fixed destination, and
the form can ask the user to choose between eligible tasks. Consider a task
entity with a stable identifier and localized title when a future action accepts
a specific task in Shortcuts or Siri. Consider record entities and on-device
Spotlight indexing when there is a concrete need to find or resume a record.

## Execution

Read progress from the existing App Group widget summary. The Expo app and its
engine own the day boundary and calculate the totals. Authenticate on the
device before sharing progress. Treat a missing, unreadable, unsupported, or
expired summary as unavailable and prompt the user to open Hardline. For a
current summary with no active day, give a separate response. Return the
localized progress response to Shortcuts and Siri.

Use foreground App Intents for the two entry forms. Hand off only a fixed
destination through a native entry point, then deliver it to the Expo router
after the store and navigation are ready. Cover both initial launch and an
already-running scene. Use the same routes as the widget. Each form retains its
existing validation and save behavior.

## Validation and future surfaces

Build both app and widget from Expo prebuild and inspect the extracted App
Intents metadata and localizations. Test the three system entry points and
cold and warm route delivery on the simulator where available. Verify fresh,
expired, and absent progress summaries. Record any remaining device-only
checks separately, including spoken Siri and locked-device authentication.

These shortcuts can be surfaced by Shortcuts, Siri and Spotlight. The existing
widget links already use the focused forms. A Control Center or Lock Screen
control for opening an entry form is a follow-up candidate. Evaluate
`AppEntity` and `IndexedEntity` when actions need to select existing content,
and Apple Intelligence schemas when an available schema matches an actual
Hardline workflow.

## Commit checklist

- [x] Register and localize the progress and form App Intents and App Shortcuts.
- [x] Deliver both form destinations to the hydrated app on cold and warm invocation.
- [x] Run `npm run check`, compile iOS from Expo prebuild, and verify the App Intents metadata and runtime handoff where supported.
- [x] Update README and the affected living docs with the supported system actions, runtime behavior, and verification limits.
