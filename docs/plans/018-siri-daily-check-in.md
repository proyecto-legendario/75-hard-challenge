---
plan: 018-siri-daily-check-in
status: in-progress
created: 2026-12-11
---

# 018 — Fill and update the daily challenge with Siri

Let users report or correct several items in their active challenge with one Siri check-in. For example, “En Hardline, registra que hice 45 minutos de ejercicio al aire libre, leí 12 páginas, tomé dos porciones de agua y cumplí mi dieta.” Hardline prepares the requested changes for the current logical day, shows which items still need input, and applies the reviewed changes. Support built-in and custom challenges in English and Spanish.

The plan lives on a separate branch based on main. Plan 017 has landed on main and provides exercise history and its add/edit form.

## Siri entry points

Expose “Log my day in Hardline” / “Registra mi día en Hardline” and “Update my day in Hardline” / “Actualiza mi día en Hardline” through App Intents and App Shortcuts. A shortcut trigger can include up to one dynamic parameter. Test whether Siri can pass several details from one utterance on a physical iPhone. Support a guided check-in through focused task actions and prompted parameters when conversational extraction is unavailable. Also prototype whether Siri can supply a dictated check-in to a text parameter. Accept only changes that the app can resolve and validate, and carry unresolved details into review.

- [Apple App Intents](https://developer.apple.com/documentation/appintents)
- [Adding parameters to an app intent](https://developer.apple.com/documentation/appintents/adding-parameters-to-an-app-intent)
- [App Shortcuts trigger phrase rules](https://developer.apple.com/videos/play/wwdc2025/244/?time=748)
- [Verifying App Intents](https://developer.apple.com/documentation/appintents/verifying-your-app-intents-implementation)

## Daily fields and corrections

| Daily field                           | Add or update behavior                                                                                                                                                                                                                                                     |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Water and custom counters             | Distinguish “add two servings” from “set my total to six.” Show the current and proposed totals in the task's configured unit. Convert only when the unit and conversion are defined. Ask which unit the user meant when ambiguous.                                        |
| Reading                               | Record the page count against the reading task and optionally prepare a book log entry or correction with the supplied details. Reuse the existing reading behavior and check that one request credits the page count once.                                                |
| Exercise                              | Add or correct a manual exercise log entry with activity and duration. For checklist credit, resolve the exact workout task and ask for any missing details, such as whether it was outdoors. Preserve the existing Apple Health task matcher and imported-entry behavior. |
| Diet and custom checkboxes            | Apply explicitly reported completion or correction to the matched task. Leave unspecified tasks as they are.                                                                                                                                                               |
| Timers                                | Use the existing timer actions for start, stop and any supported duration update. Ask for clarification if the user mixes a timer command with a claim of elapsed time.                                                                                                    |
| Task notes and daily notes            | Prefill supplied text and distinguish append from replace. Let the user review dictated text with the other changes.                                                                                                                                                       |
| Progress photo and custom photo tasks | Open the existing camera or photo picker for the selected task. Keep the task pending until a photo is attached successfully.                                                                                                                                              |

Resolve task names against the active challenge definition and its localized titles, with stable task IDs behind the review. Preview names and values side by side when a phrase matches multiple tasks or records. Keep previous values visible for corrections, and require selection before changing an ambiguous reading, exercise or photo record. The default date follows the engine's custom day end. Show the resolved date and attempt, and allow a correction to a prior day only where the app already permits it. If there is no active challenge, open the existing start flow.

```mermaid
flowchart TD
    A[Start a daily check-in from Siri or Shortcuts] --> B[Capture several details or ask guided questions]
    B --> C[Load the active challenge and resolve the logical day]
    C --> D[Map the request to task and log changes]
    D --> E{Any ambiguous or missing values?}
    E -->|Yes| F[Ask or highlight fields to resolve in Hardline]
    E -->|No| G[Open the daily review]
    F --> G
    G -->|Save reviewed changes| H[Validate and persist]
    G -->|Cancel| I[Discard draft]
    H --> J[Show saved values and remaining tasks]
```

```mermaid
flowchart TD
    A[Request a correction] --> B[Load original values and candidate records]
    B --> C{Unique target?}
    C -->|Yes| D[Preview old and new values]
    C -->|Several matches| E[Choose the task or record]
    E --> D
    C -->|No match| F[Show the task or day for review]
    D -->|Save| G[Recheck record and apply the correction]
    D -->|Cancel| H[Keep original values]
```

```mermaid
flowchart TD
    A[Request a progress photo] --> B[Open the selected photo task in Hardline]
    B --> C[Take a photo or choose one from the library]
    C -->|Photo attached| D[Update the photo task through the existing flow]
    C -->|Cancel or error| E[Keep the current task state]
```

## Native handoff and persistence

Register Swift App Intents through Expo prebuild and verify metadata discovery after a clean build. Deliver drafts through a local native bridge on cold and warm launch. Use request IDs, wait for store hydration and consume each request once. Keep payloads out of URLs and logs. Hardline stores the data on-device and uses its existing app store, repositories, challenge engine and validation. Revalidate the date, attempt and current values before applying edits. Avoid applying changes to an attempt that was restarted while a review was open.

Stage edits as a single review. Use a transaction for the confirmed set of compatible data writes and trigger derived updates after commit. Camera or picker actions continue through their existing flow, with pending status shown in review. Distinguish pending and saved values so a retry cannot duplicate a counter increment or log entry. Apply existing attempt rules to corrections and show any resulting change in challenge status.

Prototype hands-free saving on a physical iPhone for validated changes that need no media or in-app selection. Ship it only if Siri can read back the date and changes for explicit confirmation, persist through the same validated and retry-safe path, and report the actual result. Protect daily details when the phone is locked. Use in-app review if any condition fails.

```mermaid
flowchart TD
    A[Resolve the daily request] --> B{Eligible for verified Siri-only saving?}
    B -->|Yes| C[Read back the date and proposed changes]
    C -->|Confirm| D[Revalidate and commit once]
    C -->|Cancel| E[Discard draft]
    D -->|Saved| F[Report saved changes]
    D -->|Failed| G[Report failure]
    B -->|No| H[Open Hardline for review or photo capture]
```

## Test strategy

| Environment                     | Coverage                                                                                                                                                                                                                                  |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Jest through `npm run check`    | Verify task resolution for 75 Hard and custom challenges, partial input, counter increments and corrections, logical day boundaries, an attempt restarting during review, and replay without duplicate credit.                            |
| iOS Simulator development build | Send a test payload through the same Swift-to-Expo handoff used by Siri. Verify cold and warm launch, edit, cancel, save, and the results in Today. Use Shortcuts to check that the actions are discoverable and executable.              |
| Physical iPhone                 | Verify spoken multi-field requests, dictation and guided prompts in English and Spanish. Test with Apple Intelligence enabled and disabled where supported. Cover locked-device behavior and confirm whether hands-free saving is viable. |

The initial guided prototype accepts one checkbox or counter change per
request. In a simulator development build with an active challenge, use
**Developer Tools → Test daily check-in** to send a draft through the native
inbox. For the system entry point, add **Review Daily Check-in** in Apple
Shortcuts and run it both with Hardline closed and already open. The first
review should let you select a task, change the amount, save or cancel.

For the first device test, say “En Hardline, registra que entrené 45 minutos al aire libre, leí 12 páginas y tomé dos porciones de agua.” Expect all three changes to reach review and save exactly once on confirmation. Use this result to determine whether to offer single-utterance entry or start with guided prompts.

## Commit checklist

- [x] Connect the guided checkbox and counter prototype to the review screen. Verify the shared native inbox on warm and cold launch in the simulator, editing and canceling in review, and saving a counter once. Verify that the app bundle contains the shortcut action and both trigger phrases.
- [ ] Prototype both shortcut entry points on a physical iPhone in English and Spanish. Verify guided prompts, multi-field requests, dictation, device and OS availability, and the behavior with Apple Intelligence enabled and disabled where supported.
- [ ] Implement draft handoff and daily review. Verify built-in and custom task resolution, all five task types, counter increments and corrections, ambiguous requests, logical day boundaries, and attempt changes between draft and save.
- [ ] Integrate the reading log and the exercise log. Verify existing manual entries, imported exercise entries, and that workout and reading credit are never applied twice.
- [ ] Integrate the existing photo flow. Verify cancel, denied permissions, attachment failure, and successful completion.
- [ ] If the prototype passes, implement hands-free confirmation and atomic, retry-safe saving for eligible changes.
- [ ] Run `npm run check` and a clean native build. Verify cold and warm launches, locked-device behavior, failed writes, request replay, cancellation and partial input on a physical iPhone.
- [ ] Update the affected living docs and README with supported daily requests, review behavior and device or language limits.
