---
plan: 037-testflight-release-candidate
status: in-progress
---

# 037 — TestFlight release candidate 1.0.1

Build and upload a normal-launch TestFlight candidate `1.0.1 (5)`. Builds
`1.0.0 (3)` and `(4)` passed individual and combined startup diagnostic checks,
but those builds held automatic startup integrations back. This candidate
must be built without `EXPO_PUBLIC_STARTUP_DIAGNOSTICS` so the owner can verify
the real launch path. Keep the diagnostics option available for future
investigation. Upload to TestFlight only; do not submit for public App Review
until the owner confirms normal startup on the affected iPhone.

## Commit checklist

- [x] Create this plan and set app/package version `1.0.1`, iOS build number `5`.
- [x] Update living docs to record the normal-launch candidate and the unresolved
      startup crash.
- [x] Run `npm run check`.
- [x] Regenerate iOS, archive/export signed `1.0.1 (5)` with diagnostics unset,
      and verify version, build number, and signing entitlements in the IPA.
- [x] Upload to App Store Connect and confirm build `5` is `VALID` in TestFlight.
- [ ] Owner installs build `1.0.1 (5)` and confirms upgrade cold launch,
      force-quit/relaunch, and launch after device restart on the affected iPhone.
