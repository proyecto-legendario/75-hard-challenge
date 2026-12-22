# 034 — iOS distribution signing

status: done

Use the registered `com.legendario.hardline.progresswidget` identifier for the widget. Apple lists App Groups for this identifier. Confirm the distribution profile includes `group.com.legendario.hardline` for both targets.

## Commit checklist

- [x] Update the widget target configuration and regenerate the native project.
- [x] Configure App Store distribution signing for the app and widget, then archive and validate an uploadable build.
- [x] Update the affected signing instructions in README.md, docs/app-store.md, and docs/known-limitations.md.
