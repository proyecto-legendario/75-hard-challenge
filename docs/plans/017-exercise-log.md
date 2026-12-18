---
plan: 017-exercise-log
status: done
created: 2026-12-11
---

# 017 — Exercise log

Track daily activities such as running, strength training, basketball and hiking from Apple Health or manual entry. Add an Exercise tab, a collapsible section on Today, a widget shortcut, and a top-three summary in Progress and the shared progress grid.

## Exercise entries and daily history

- Add an Exercise tab between Reading and Settings. Use a distinct activity icon and a localized VoiceOver label in the icon-only tab bar. Show day groups newest first, each with a total in minutes and individual activity rows with type, duration and source. Offer Add Exercise in the tab and an empty state when the log has no entries.
- Use one localized activity catalog and icon map for both sources. Start with strength training (dumbbell), walking (walking person), running (running shoe), basketball (ball), hiking (hiker), cycling, swimming and Other. Map additional HealthKit activity types where supported and display unknown types as Other. Verify symbol availability on the supported iOS runtime.
- Keep entries on-device. Add a migration and repository with UUIDs, timestamps and soft deletion. Manual entries record a logical day, activity type and positive whole minutes. Default to the current logical day and allow dates through today for missed entries. Retain HealthKit UUID, start instant, source and reported duration for imports. Preserve exercise records and tombstones in the local database across migrations. The app currently has no backup and restore feature.
- Allow edits to manual entries. Imported entries show their source and can be hidden from the log locally. A tombstone prevents a hidden workout from reappearing on refresh. Show the day's entries before adding manually so users can spot an activity already logged by Apple Health. A manual entry and an import are distinct records even if their type and duration match.
- Keep exercise logging separate from challenge task completion. The existing HealthKit task matcher remains responsible for automatic workout credit. Use engine day boundaries for display, import grouping and progress calculations.

```mermaid
flowchart TD
    A[Tap Exercise in the tab bar] --> B{Any exercise entries?}
    B -->|Yes| C[See day groups and total minutes]
    B -->|No| D[See empty state]
    C --> E[Open an activity]
    E --> F{Source}
    F -->|Manual| G[Edit and save]
    F -->|Apple Health| H[View source or hide locally]
    C --> I[Add Exercise]
    D --> I
    G --> C
    H --> B
```

## Today and manual entry

Place a collapsible **What exercise did you do?** section directly above **¿Qué leíste?** and before today's notes. Match the reading section's disclosure pattern with a count and a View All link. Expanded, show activities for the current logical day, total minutes and Add Exercise. The form uses a dropdown for activity type, a minutes field, a day field and an explicit Save button. Keep the draft visible when validation or saving fails.

```mermaid
flowchart TD
    A[Open Today] --> B[Expand exercise section above Reading]
    B --> C[See today's activities and total]
    C -->|View All| D[Open Exercise history]
    C -->|Add Exercise| E[Choose activity from dropdown and enter minutes]
    E --> F[Save]
    F --> G{Valid and saved?}
    G -->|Yes| H[Return to Today with updated activity and total]
    G -->|No| I[Show error and keep draft]
    I --> E
```

## Apple Health import

Reuse the existing Apple Health connection and refresh path. Extend the workout adapter to expose HealthKit's activity type and reported workout duration for the log. Import the current logical day when connecting or refreshing and backfill from the active attempt's start on first successful sync. Continue importing across challenges when the connection is enabled. Persist successful sync coverage separately from task matching, revisit a recent window to pick up late arrivals, and provide a retryable history refresh from the Exercise tab for older records. Import by HealthKit UUID with a database uniqueness constraint. Assign workouts crossing a day boundary to the logical day of their start. Leave manual logging available when HealthKit is unavailable or returns no readable workouts.

```mermaid
flowchart TD
    A[Connect Apple Health in Settings] --> B[Request workout read access]
    B --> C[Refresh from Today or Exercise]
    C --> D{Workout query result}
    D -->|Workouts| E[Map activity types and logical days]
    E --> F[Upsert by HealthKit UUID]
    F --> G[Refresh day totals and Progress]
    D -->|Empty or unavailable| H[Show relevant status and allow manual entry]
    D -->|Error| I[Keep saved entries and allow retry]
    I --> C
```

## Progress and shared grid

Use the attempt's displayed logical-day range for both Progress and its exported grid. Rank exercise types by total logged minutes, break ties by stable catalog order, and show up to three icons in rank order. Give the in-app icons localized accessibility labels with type and total minutes. Hide the row when there is no exercise in range.

Add the same icons to all current grid designs, including Classic, Recap and both Overlay color variants. Reserve a dedicated row in the layout calculation alongside existing insights. Recover vertical space by tightening outer padding and inter-section gaps while preserving readable labels, grid cell legibility, balanced margins and the current export aspect ratio. Use the same geometry for preview and capture. Check long challenges, two languages, both insight rows present, and transparent overlays on contrasting backgrounds. Keep grid export behind the existing unlock.

```mermaid
flowchart TD
    A[Open Progress] --> B[Sum exercise minutes by type for the displayed attempt]
    B --> C[Show up to three ranked icons]
    C --> D[Open Share Grid]
    D --> E[Preview selected design with the same icons]
    E --> F{Grid export unlocked?}
    F -->|Yes| G[Capture image and open iOS share sheet]
    F -->|No| H[Open existing unlock flow]
    H -->|Unlocked| E
```

## Widget shortcut

Show icon-only shortcuts in the medium widget. Use a book with a plus sign for Add Reading and a dumbbell with a plus sign for Add Exercise. Keep localized VoiceOver labels and use the existing deep-link pattern. The exercise link opens the manual form and resolves the current logical day when the app opens. Fit both shortcuts across English and Spanish and handle older widget summaries that lack the new label. Verify cold and warm launches, Save and Cancel.

```mermaid
flowchart TD
    A[Tap Add Exercise on the widget] --> B[Open Hardline through the exercise link]
    B --> C[Resolve current logical day and open the manual form]
    C --> D{User action}
    D -->|Save| E[Persist entry and show updated Today section]
    D -->|Cancel| F[Return to Today]
```

## Commit checklist

- [x] Add local exercise storage, migration compatibility, activity catalog and tests for day grouping, totals, ranking and ties.
- [x] Extend Apple Health import and cover type mapping, duplicate syncs, late arrivals, hidden entries, failures and custom day boundaries. Verify existing task matching with fixtures and workout import on an iPhone with Apple Health data. Shipped in `c85fdf1`; the
      iPhone import with real Health data is not recorded.
- [x] Build Today disclosure, manual form and Exercise tab. Verify add, edit, hide, validation, empty states, navigation and localization.
      Shipped in `c85fdf1`; plans 024 and 025 later moved logging into the workout
      task cards.
- [x] Add Progress icons and tighten all grid variants. Verify matching rankings, non-overlapping layout and captured files with zero through three exercise icons, existing reading insights and long grids. Check locked and unlocked export paths.
      Shipped in `c85fdf1`; the captured-file checks are not recorded.
- [x] Add the widget shortcut and verify layout and deep links on iOS, including compatibility with older summary payloads. Shipped in `c85fdf1`; the on-device check is not recorded.
- [x] Run `npm run check` and the native compile check. Update `README.md`, `docs/use-cases.md`, `docs/user-flows.md`, `docs/screens.md` and `docs/known-limitations.md` in the commits that change the documented behavior.

## Execution after approval

Use a dedicated plan worktree on `feat/017-exercise-log`. Build storage and the catalog first. Then assign three independent builder units to HealthKit import, Exercise history and manual entry, and Progress/share layouts. Build the widget shortcut once the manual route is available. Run a reviewer pass after integration and track acceptance in cerebro.
