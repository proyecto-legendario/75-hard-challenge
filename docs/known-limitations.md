# Known limitations

Living doc. List what does not work or is not verified yet.

Product not built yet; this list records the v1 scope cuts the MVP plan
accepts up front. Each entry notes the likely future fix.

1. **No reminders or push notifications.** The user must remember to open
   the app; a day left unchecked fails silently. → Notifications (web push
   or native) after v1.
2. **Water is a boolean.** One gallon or nothing; no partial amounts. →
   Optional partial logging with a progress bar.
3. **Workouts have no duration tracking.** Two checkboxes plus free-text
   note; "45 minutes" is on the honor system. → Timers or fitness-api
   integration if ever wanted.
4. **Reading has no page accounting.** Ten pages is a checkbox; no book
   library or progress across the challenge. → Book list with pages-read
   totals.
5. **A day closes at local device midnight.** Timezone changes mid-attempt
   (travel) can shift the boundary; no per-user timezone setting yet. →
   Fixed stored timezone per user.
6. **Editing a past day can rewrite the streak.** Late edits re-evaluate
   pass/fail with no audit trail of the correction. → Edit log if it ever
   matters.
7. **No data export.** Photos and history live only in the app's storage. →
   Export (photos zip / JSON) once storage backend is decided.
8. **No multi-user or sharing.** Single-user product by design; no
   accountability-partner features. → Deliberate non-goal for v1.
