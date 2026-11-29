# Use cases

Living doc. One section per use case; keep current with the product.

The daily rule set is the standard 75 Hard challenge: strict diet (no cheat
meals, no alcohol), two 45-minute workouts (at least one outdoors), one
gallon (3.7 L) of water, ten pages of nonfiction, one progress photo. Fail
semantics are strict per D04. Stack and UI language are still open (D02).

## Attempt lifecycle

- **UC-1 Start an attempt** — Start day 1 of a 75-day attempt; declare the
  diet once (free-text description of the plan being followed). One active
  attempt at a time.
- **UC-2 Daily check-in** — Open today's card and check off the five tasks:
  diet, workout 1, workout 2 (at least one marked outdoors), water, pages,
  photo. All five checked = passing day.
- **UC-8 Fail and restart** — End of day with any task unchecked fails the
  day; the app archives the attempt (days completed, failure reason is
  inferred from the unchecked tasks) and offers to start a new attempt at
  day 1 (D04).
- **UC-9 Attempt history** — List past attempts: start/end dates, days
  completed, which task broke each one. Read-only.

## Daily tasks

- **UC-3 Water** — Check the water task done. Gallon is a single boolean for
  v1; no partial-amount logging.
- **UC-4 Workouts** — Check each workout done and mark at least one as
  outdoors. Free-text note optional (e.g. "run, 5k").
- **UC-5 Reading** — Check ten pages read. Book title optional free text.
- **UC-6 Progress photo** — Upload one photo for the day. A day does not
  pass without it.

## Review

- **UC-7 View streak and progress** — See current day number (day N of 75),
  the calendar of passing/failing days for the attempt, and completion
  percentage.
- **UC-10 Edit a past day** — Reopen a completed day inside the current
  attempt to fix a mistake (e.g. forgot to check water). Editing a day that
  decides pass/fail re-evaluates the streak.
