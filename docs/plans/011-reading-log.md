---
plan: 011-reading-log
status: in-progress
created: 2026-12-06
scope: reading log per task and day with optional summaries, a widget shortcut to add material, a Reading tab, top genres on the shared grid card, and layout regression checks.
reviewer: @Drakjoakas (Joaquín Sandoval)
---

# 011 — Reading log

## Goal

When the reading task of a day gets pages, the user can record the
books they read. Each entry represents a book, with an optional link to
its listing or reference page. Everything is optional: skipping never
affects the checklist, the day or the streak.

Success is: under the reading counter, the user can fill in as many
materials as were read, each with a name and optionally a link, a page
count, a genre or topic and a summary in their own words. The Home Screen
widget offers a shortcut to add a material for today. The Reading tab
lists everything logged, including summaries, and the shared grid card
shows the most-read genres without covering the title or other content.

The trigger is data, not code. A task opts in through a flag in the
challenge definition, so built-in templates and custom challenges share
one mechanism — the same way difficulty lives in the definition (D09).
In the three built-in templates the reading task is a `counter` (ten
pages).

No dependency on plans 008–010. Only the living docs overlap with 008;
whichever lands second resolves those by hand.

## Owner decisions (confirmed by the owner, 2026-12-06)

- **Inline list, no modal.** The list sits under the reading task and
  appears once the task has progress today (any value above zero, or
  done) or already has materials. Its header is a collapsible dropdown
  (with chevron and entry count) so the user can collapse or expand it.
  When there are no materials yet, it starts with one blank entry; once
  an entry has content, no second blank entry is added automatically —
  instead, a `+ Add` button below the list lets the user add another
  entry on demand. A blank entry is never saved and never shows an error.
- **Explicit submission.** Draft fields do not save while the user is
  typing. A clear Submit button saves the completed entry after the
  user has entered its details and optional summary. The entry needs a
  book title. Submitting without one shows an inline hint. A link that
  is not a web address shows an inline error and is not saved. Editing
  an existing entry also requires Submit to save changes. Removing a
  saved entry asks for confirmation.
- **Book-only entries.** Each material is a book. The title is required
  and limited to 120 characters. Links may point to a book listing or
  reference page, but arbitrary articles and blog posts are outside the
  reading log's scope. No URL type classifier or network lookup is
  added. The optional link accepts `http` or
  `https`, 2048 characters; a bare domain gets `https://`), pages (whole
  number, never checked against the counter) and genre or topic (free
  text, 40 characters). While the genre field is focused, the genres
  already used in the attempt are offered as chips, so spelling stays
  consistent. Up to 20 materials per task per day, in the order entered.
- **Reading tab `/library`**: a fifth tab next to Photos, with every
  material grouped by attempt (newest first) and its day on each row; a
  row with a link opens it when tapped. The inline list has a "See all"
  link that opens the tab. A separate screen reached from Progress was
  considered and replaced by the tab.
- **Top genres on the grid card**: up to three, ranked by number of
  materials, counted over the whole attempt shown on the card, and
  hidden when there is nothing to show. Labels that differ only in case
  or spacing count as one. Counting only the days of the current streak
  was declined; under Hard difficulty both windows are the same.
- **Task flag `logMaterial: true`** on `TaskDefinition`, any task type.
  The three built-in templates set it on their `reading` task; the
  custom challenge editor gets a "Log what you read" toggle per task.
  Matching the task id `reading` in code was rejected: custom
  challenges could not use it, and it is not data.
- **Metadata only**: materials never change whether a task or a day
  passes. The engine (`src/engine/evaluate.ts`) is not touched.
- **Gating**: saving materials is a check-in (`isUnlocked('checkIn')`
  plus `canWriteDay`), exactly like the day note; viewing is never
  gated. This stays correct after plan 008 (D13) without changes.
- **Links open outside the app** through `expo-linking` (already
  installed). The app never fetches a link, so D10 stands.

## Non-goals

- Fetching titles, previews or genres for a link (needs network, D10).
- A fixed list of genres, or genre statistics beyond the grid card.
- Top genres on milestone, photo or compare cards.
- Attachments (PDFs, images) and reordering controls.

## Owner-requested additions

- **Reading summary.** Each book has an optional multiline summary
  written by the user. It is saved only when the user submits the entry
  and can be cleared by submitting the edit. The Reading tab lets the user
  read the full summary, with a separate control for opening the source
  link. Summaries stay on the iPhone and are excluded from widgets and
  shared cards.
- **Add from the widget.** An “Add reading material” shortcut on the
  Home Screen widget opens Hardline and brings the user directly to a
  new entry under today's eligible task. If multiple tasks have
  `logMaterial` enabled, the app lets the user pick one. The shortcut
  works before the counter has progress and uses the app's existing
  save rules and day boundary. With a locked or non-editable day, no
  active attempt, or no eligible task, the app explains why entry is
  unavailable. The widget keeps using its App Group summary and
  delegates entry and storage to the app.
- **Layout regression.** Fix the grid share preview reported in
  “Compartir cuadrícula,” where the grid covers the title. The preview
  and exported image must keep the icon, title, grid, genre pills and
  stats readable and clear of each other.

## Flow wireframes

The wireframes show the entry points and the screens/actions in this
plan. Draft fields stay local until Submit succeeds.

```mermaid
flowchart TD
    WIDGET["Home Screen widget<br/>Add reading material"] --> APP["Open Hardline"]
    TODAY["Today<br/>Reading task"] --> LIST["Inline book list"]
    APP --> ROUTE{"Eligible task today?"}
    ROUTE -->|One| FORM["New book form"]
    ROUTE -->|Several| PICK["Choose task"]
    PICK --> FORM
    ROUTE -->|None, locked, or unavailable| BLOCK["Explain why adding is unavailable"]
    LIST --> FORM
    FORM --> FIELDS["Title, link, pages, genre,<br/>optional reading summary"]
    FIELDS --> SUBMIT["Submit"]
    SUBMIT --> VALID{"Valid title and link?"}
    VALID -->|No| ERROR["Show inline error<br/>Keep draft for correction"]
    ERROR --> FIELDS
    VALID -->|Yes| SAVE["Save on device"]
    SAVE --> LIST
    SAVE --> LIBRARY["Reading tab<br/>Browse books and summaries"]
    LIBRARY --> SOURCE["Open book link externally"]
    SHARE["Share grid"] --> CARD["Preview and exported card<br/>grid, genres, stats"]
```

Editing a saved book follows the same form and Submit flow. Removing a
saved book asks for confirmation. The widget shortcut starts a new
entry, while Today and the Reading tab remain the normal in-app paths.

## Commit checklist

Items describe logical work units; commits require a separate user
request.

1. [x] Challenge schema: `TaskDefinition.logMaterial?: boolean` in
       `src/engine/types.ts`; `parseChallengeDefinition` keeps a boolean
       and rejects any other value as `bad-task`; the three templates in
       `src/challenges/templates/` set `"logMaterial": true` on their
       `reading` task. `schemaVersion` stays 1: the field is optional
       and additive, and older builds drop it. Tests in
       `src/challenges/__tests__/schema.test.ts`: parse, reject a
       non-boolean, export round trip, templates carry the flag.
2. [x] Data: migration 2 in `src/data/migrations.ts` creates
       `reading_materials` (common columns plus `attempt_id`, `day_key`,
       `task_id`, `name`, `url`, `pages`, `genre`) with an index on
       (`attempt_id`, `day_key`), listed by `created_at`. Records and
       `MaterialRepository` (`listAll`, `create`, `update`, `remove`) in
       `src/data/repositories.ts`; SQLite implementation in
       `src/data/sqlite/repositories.ts`; `wipeAll` includes the table.
       Tests in `src/data/__tests__/repositories.test.ts`: create,
       update and remove; removed rows stay hidden; a v1 database with
       rows upgrades to v2 and keeps them.
3. [x] Pure helpers in `src/features/readingLog.ts` with tests in
       `src/features/__tests__/`: limits, `normalizeMaterialUrl` (a
       regular expression, not the global `URL`, which Hermes does not
       guarantee), `normalizeGenre`, `topGenres` (ranking, ties in
       alphabetical order, case and spacing folded, limit) and the day
       window of an evaluation. Store: `materials` state for all
       attempts, loaded by `reload` and `reloadLogs`; actions
       `saveMaterial` (creates or updates by id only on explicit Submit,
       gated as decided, `invalid` on a bad item, returns the id) and
       `deleteMaterial`.
4. [x] Custom challenge editor (`src/app/challenges/edit.tsx`): a
       "Log what you read" toggle on every task card, serialized as
       `logMaterial`.
5. [x] Strings: every new key of this plan, in `src/i18n/en.ts` and
       `es.ts` (D06), so the items below add none; `privacy.p2` names
       the reading log among the data stored on the iPhone.
6. [x] Inline list: a `MaterialList` component in `src/features/`,
       rendered by `DayChecklist` right under a `logMaterial` task. One
       compact card per material: name; link and pages side by side;
       genre with its chips; an open-link button when there is a link;
       a remove button on saved entries; a collapsible dropdown header
       with entry count and a "See all" link; and a "+ Add" button
       below the list to add another entry on demand; and a Submit button
       for each draft or edited entry. Drafts remain unsaved until Submit
       succeeds, and validation errors keep the draft available to fix.
       The list owns its rows and drafts. Fields are read-only when the
       day is not editable or locked. Links and pages
       use the `url` and number-pad keyboards.
7. [x] Reading tab: `src/app/(tabs)/library.tsx`, registered in
       `src/app/(tabs)/_layout.tsx` between Photos and Settings, with
       the `book.closed.fill` icon. One section per attempt, rows with
       the name and a caption (day, date, genre, pages), link rows
       tappable, an empty state.
8. [x] Grid share card: the `grid` content of `ShareCard` gains an
       optional `topGenres` list, drawn as labelled pills between the
       grid and the stats. `/share` fills it with `topGenres` over the
       attempt on the card (active or archived). Hidden when empty.
       Other card kinds do not change.
9. [ ] `npm run check` green; the test counts in `README.md` and
       `docs/known-limitations.md` #4 match the suite. Manual pass on the
       simulator: add one page to the reading task → a blank entry
       appears → enter a book title, optional link, pages, genre and
       summary → verify nothing saves before Submit → submit and confirm
       it appears in the Reading tab → edit the summary, submit and
       verify it updates → clear the summary and submit → use “+ Add”
       for a second book → find both in the Reading
       tab → share the grid
       card and see the top genres → open a link in Safari. On the
       smallest simulator, the five tab labels fit in English and
       Spanish.
10. [x] Docs refresh in the same commit as the work:
        `docs/use-cases.md` (UC-24 log what you read, UC-25 reading log,
        and their nodes in the coverage map), `docs/user-flows.md` (one
        step in F2, new F12 and F13), `docs/screens.md` (the tab bar now
        has five tabs, a `/library` section under Tab screens, the tab
        node in the navigation graph and a "see all" edge from
        `/today`), `docs/known-limitations.md` (append: attempts started
        before this change keep a snapshot without the flag; genre is
        free text, so spelling variants can split the ranking),
        `README.md` (feature bullet), `docs/privacy-policy.md` and
        `docs/app-store.md` (reading log listed as on-device data),
        `AGENTS.md` "Active plan" points at 011 while it runs.
11. [x] Add a nullable summary column in a new migration and wire it
        through the repository, store, inline editor and Reading tab.
        Add English and Spanish strings. Test that existing entries
        survive the migration, summaries save and reload, clearing a
        summary persists, and a book can still save without one. Summary
        writes happen only through the explicit Submit action.
12. [x] Add the widget shortcut and app destination. Keep the existing
        widget progress action where the widget family supports separate
        tap targets. Verify on the simulator from cold and warm launches,
        with zero reading progress, multiple eligible tasks, a locked or
        non-editable day, and no eligible task or active attempt. Confirm
        the shortcut uses today's engine-resolved day and saving leaves
        task progress unchanged. Regenerate the native project and verify
        that both the app and widget build. Shipped in `5209143`; the
        simulator scenarios above are not recorded.
13. [ ] Fix the grid-card overlap and add a regression check. On the
        smallest supported simulator and the iPhone 18 Pro from the
        report, open “Share grid” / “Compartir cuadrícula” and inspect
        both the preview and the exported image in English and Spanish.
        Exercise no genres and three long genres, plus larger text in
        the preview. Verify that the share sheet controls remain usable.
        Spot-check Today, the Reading tab and widget entry at narrow
        widths and larger text for overlapping or clipped content,
        including with the keyboard open in the editor.
14. [x] Update the affected living docs and privacy copy alongside the
        additions. Run `npm run check` after all additions and update
        the documented test counts as needed.

New string keys (English copy; Spanish in the same commit):
`editor.logMaterial`, `editor.logMaterialBody`, `reading.listLabel`
("What did you read"), `reading.seeAll`, `reading.add`, `reading.name`,
`reading.nameHint`, `reading.link`, `reading.linkInvalid`,
`reading.pages`, `reading.genre`, `reading.openLink`,
`reading.openFailed`, `reading.remove`, `reading.removeTitle`,
`reading.removeBody`, `tabs.library` ("Reading"),
`library.emptyTitle`, `library.emptyBody`, `library.openHint`,
`share.topGenres` ("Most read"). Section headers and day captions reuse
the `photos.attemptHeader` and `progress.dayRow` keys.

## Risks

- Saving while the user types could steal focus or duplicate a row:
  the list owns its rows and drafts for exactly this reason.
- A taller Today screen: the list only appears once the task has
  progress, and each material is one compact card.
- Genre is free text: chips and normalization keep labels together, and
  the remaining risk is documented.
- Five tabs leave less room per label: checked in both languages on the
  smallest simulator.
- Existing attempts: `attempts.definition` is a snapshot and is never
  rewritten, so an attempt started before this change has no reading
  list. Accepted and documented, not migrated.
- Overlap with plan 008: shared living docs (resolve text conflicts at
  merge) and the grid card, which 008 gates as paid sharing. This plan
  updates the card content and layout and keeps that gate.

## Planned parallel split (after approval)

Worktree `../75hard-011-reading-log`, branch `feat/011-reading-log`.

- **Unit A — builder** (data, helpers, store): items 2 and 3. Writes
  `src/data/**`, `src/state/appStore.ts`, `src/features/readingLog.ts`
  and its test.
- **Unit B — builder** (schema, editor, strings): items 1, 4 and 5.
  Writes `src/engine/types.ts`, `src/challenges/**`,
  `src/app/challenges/edit.tsx`, `src/i18n/*.ts`. Parallel with A; no
  shared files.
- **Unit C — builder** (inline list): item 6, after the reports of A
  and B. Writes `src/features/MaterialList.tsx` and
  `src/features/DayChecklist.tsx`.
- **Unit D — builder** (Reading tab): item 7, after A and B. Writes
  `src/app/(tabs)/library.tsx` and `src/app/(tabs)/_layout.tsx`.
- **Unit E — builder** (grid card): item 8, after A and B. Writes
  `src/components/ShareCard.tsx` and `src/app/share.tsx`. C, D and E
  run in parallel; no shared files.
- **Unit F — orchestrator**: items 9 and 10 (the living docs are
  outside the builder's write scope).
- **Unit H — builder** (summary): item 11. Writes the data, store,
  reading editor, Reading tab and summary strings.
- **Unit I — builder** (widget): item 12. Can start on the widget and
  route alongside H; integrates the entry flow after H's editor changes.
- **Unit J — builder** (layout): item 13. Can run alongside H and I on
  the share card; completes the reading and widget entry checks after
  both land.
- **Unit K — orchestrator**: item 14, after H–J.
- **Unit G — reviewer** after A–F and H–K: diff review against D06, D10,
  D11, D12 and this checklist, then the `npm run check` gate.
