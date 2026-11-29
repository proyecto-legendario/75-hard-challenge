# User flows

Living doc. One section per flow; keep current with the product.

Fail semantics are strict (D04). Stack, auth and UI language are still open
(D02), so flows describe behavior only, no routes yet.

## F1 — First run: start an attempt

1. User opens the app → no active attempt → welcome screen explains the five
   daily tasks and the strict rule (miss one = restart at day 1).
2. User declares the diet (free text, e.g. "no sugar, no alcohol, calorie
   deficit") → starts the attempt.
3. App creates the attempt, lands on today's check-in card, day 1 of 75.

## F2 — Daily check-in

1. User opens the app → today's card lists the five tasks with checkboxes.
2. User checks tasks as they happen during the day (workout done at morning,
   pages at night); order is free.
3. When all five are checked the day is marked passing and the streak
   counter advances.
4. Leaving tasks unchecked and moving past local midnight closes the day as
   failing (see F4).

## F3 — Progress photo

1. User opens the photo task on today's card → captures or selects one
   photo.
2. App stores it attached to the day; the task checks off.

## F4 — Missed task: fail and restart

1. A day closes (local midnight, or user opens the app the next day) with
   any task unchecked.
2. App marks the day failed, archives the attempt with its completed-day
   count and the failing tasks, and shows "Attempt ended on day N — start
   over?".
3. User confirms → new attempt, day 1, diet declaration carried over
   (editable).

## F5 — Review progress and history

1. User opens the progress view → current day number, completion percentage,
   calendar of passing/failing days for the active attempt.
2. User opens history → one row per past attempt: dates, days completed,
   the task that broke it.
3. User taps a past attempt → read-only detail of its days.
