# 029 — Notification levels

status: in-progress

## Goal

Let users choose how often Hardline reminds them. Show the schedule before asking for notification permission.

- Basic keeps the morning check-in and the warning before day end.
- Throughout the day starts with general reviews at 09:00, 14:00 and 19:00.
- By activity offers up to eight water, three exercise, three diet, two reading and one photo reminder per day.
- Keep schedules local, pause them with Off, and refresh on foreground. Omit reminders for completed activities. Retain manual times for custom challenges.

## Commit checklist

- [x] Add the level picker, schedule editing, bilingual copy and bounded reminder planning.
- [x] Pass automated checks and export the iOS JavaScript bundle.
- [ ] Verify simulator onboarding and schedule editing, then verify delivery and local time changes on an iPhone.
- [x] Update the affected living docs.
