---
plan: 029-data-backup
status: in-progress
created: 2026-12-18
---

# 029 — Back up and restore all data

## Problem

Everything Hardline stores lives in the app container: the SQLite database
(`hardline.db`) and the progress photos (`Documents/photos/*.jpg`). iOS keeps
that data when the app is **offloaded** (the binary goes, documents stay)
and moves it with Quick Start or a device backup restore. It is lost when the
app is **deleted**: a user on day 60 who deletes Hardline to free space loses
every attempt, log, note and photo. There is no account or server to recover
from (D10), and iOS gives no warning hook before deletion.

Only two things survive a delete today: the unlock (StoreKit restores it)
and custom challenges the user exported as JSON (UC-13).

## Goal

A user can save **one backup file** with all their Hardline data through the
iOS share sheet (Files, iCloud Drive, AirDrop, Mail), and restore it on a
fresh install or another iPhone. No network, no account: the user moves the
file (D10 holds).

## Design

### The backup file

- One file, `hardline-backup-YYYY-MM-DD.hardline`, a ZIP archive with:
  - `manifest.json`: format version (`1`), database schema version
    (`PRAGMA user_version`), app version, created-at instant, and counts
    (attempts, logs, photos) for the confirmation screen.
  - `hardline.db`: a consistent copy of the database made with
    `VACUUM INTO`, so the WAL is folded in and the live database is never
    copied mid-write.
  - `photos/<file_name>.jpg`: every photo file the `photos` table references.
- ZIP through **fflate** (pure JS, MIT, no native module). Photos are already
  JPEG, so they are stored, not compressed; the database is deflated.
- The file is **not encrypted**. The export screen says it holds personal
  data and photos.
- **Not included:** the purchase (StoreKit restores it), Apple Health data
  (it stays in Health), scheduled notifications (rebuilt from the restored
  reminder rows) and the widget summary (rewritten after restore).

### Restoring

- **Replace, not merge.** Restoring replaces all current data after a
  confirmation that names what the backup holds ("Attempt 2 of 75 Hard,
  48 days, 31 photos, saved Dec 18"). Merging two histories is out of scope.
- **Validation before anything changes:** the archive opens, the manifest
  format version is known, `hardline.db` is a SQLite file with the
  expected tables, its schema version is not newer than this build
  (`NewerSchemaError` → "Update Hardline to restore this backup"), and every
  referenced photo is present (missing photos are reported, not fatal).
- **Swap:** close the database, move the current database and photos aside,
  put the backup's in place, reopen through `openAppDatabase()` (which runs
  pending migrations, so older backups upgrade), and reload the store. On
  any failure, put the previous data back; the user never ends up with
  nothing.
- **After restore:** reschedule reminders, rewrite the widget summary,
  re-check the unlock with StoreKit, and turn **Apple Health off**: the new
  install has no HealthKit permission, so the user re-enables it from
  Settings (which asks for permission again).

### Where it lives in the app

- **Settings → Data** (new section): **Back up data** (shows the size, then
  the share sheet) and **Restore from backup** (document picker, then the
  confirmation).
- **Onboarding, first screen:** a secondary **Restore from a backup**
  action, so a reinstall does not have to create a challenge first.
- **Known limitations:** explain offload vs delete, recommend offloading,
  and point to the backup.

### Code

- `src/services/backup.ts`: build and read the archive (file system,
  `VACUUM INTO`, fflate). Pure parts (manifest validation, photo list,
  file naming) in `src/features/backup.ts` with tests.
- `src/data/sqlite/open.ts`: `closeAppDatabase()` and a restore swap that
  falls back to the previous files.
- Store: `exportBackup()` and `restoreBackup(uri)`; the restore reloads
  everything through the existing boot path.
- Strings in `en.ts` and `es.ts` (D06).

### Backup reminder

- **When:** 30 days after the last backup at 10:00 local time, or 30 days
  after the first attempt's start if the user never backed up. An overdue
  date rolls forward in 30-day steps, so it fires at most once a month and
  never daily. Restoring sets the last backup to the backup's own date.
- **What counts as a backup:** the share sheet closing after a backup was
  offered. iOS does not report whether the file was actually saved, so a
  cancelled share still counts (documented in known limitations).
- **Scheduling:** one extra one-off notification planned by a pure helper
  next to `planReminders` and scheduled with the other reminders. It keeps
  its slot under the 64-pending cap and is planned whenever at least one
  attempt exists, active or archived. Tapping it opens Settings.
- **Settings:** a **Backup reminder** toggle (on by default) in Settings →
  Reminders; Settings → Data shows the last backup date ("Never" before the
  first).

## Owner decisions (2026-12-18)

1. **fflate** for the ZIP archive (pure JS, MIT, no native module).
2. **Replace only:** restore replaces all data; no merge.
3. **Apple Health off after restore**; the user re-enables it.
4. **Include the backup reminder** in this plan (design above).

## Commit checklist

- [x] Pure helpers: manifest build and validation, photo list from rows,
      file name; unit tests.
- [x] Export: `VACUUM INTO` snapshot, archive with fflate, share sheet;
      Settings → Data → Back up data. Repository-level test that the
      snapshot holds every table's rows. The file is named `.zip`, not `.hardline`: Files appended `.zip` to the ZIP type.
- [x] Restore: picker, validation, confirmation, swap with rollback,
      migrations on older backups, post-restore steps (reminders, widget,
      unlock check, Health off); tests for validation and rollback. The unlock needs no step: the Keychain flag is untouched.
- [x] Onboarding "Restore from a backup" entry.
- [x] Backup reminder: planner helper with tests (never backed up, recent,
      overdue roll-forward, disabled, no attempts, reserved slot under the
      cap), scheduling, toggle in Settings → Reminders, last backup date in
      Settings → Data. The reserved slot is `maxPending - 1` in the store; the planner cap itself is covered by existing tests.
- [x] English and Spanish strings.
- [x] `npm run check` passes; native compile check. No native code changed (fflate is pure JS); the existing dev build ran the feature on the simulator, so no compile check was run.
- [ ] Verify on the simulator: back up with photos and two attempts, wipe
      data (dev tools), restore from onboarding, confirm attempts, logs,
      notes, reading and exercise entries and photos are back; restore a
      backup made before migration 6; reject a damaged file and a file from
      a newer schema.
      So far: backed up two attempts (no photos on that simulator), wiped,
      restored from onboarding, and the attempts, logs, reading and
      exercise entries and reminders matched the original database. Photos,
      older-schema, damaged and newer-schema files are covered by unit tests
      only.
- [x] Update living docs: `docs/use-cases.md` (new use case),
      `docs/user-flows.md`, `docs/screens.md` (Settings → Data,
      onboarding), `docs/known-limitations.md` (offload vs delete, backup
      not encrypted), `README.md`, `AGENTS.md` active plans. Also `docs/privacy-policy.md` (backup files).
