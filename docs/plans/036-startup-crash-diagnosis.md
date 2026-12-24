# 036 — iOS startup crash diagnosis

status: in-progress

Build `1.0.0 (2)` crashes on launch on iPhone17,1 running iOS 27.4 beta. The TestFlight crash report terminates with `EXC_CRASH (SIGABRT)` inside `React::ObjCTurboModule::performVoidMethodInvocation`, about 0.15 seconds after launch. Apple’s report contains no exception name, reason, or native module caller. Build 2’s price fix is unrelated to startup behavior, but the report must identify the call before a production fix is chosen.

Add a TestFlight-only, on-device startup isolation path that lets the owner boot with startup native integrations held back, then invoke each startup integration separately and report which one crashes. Keep normal launch behavior unchanged outside the diagnostic configuration. Use no analytics or network reporting. Do not submit the diagnostic build for App Review.

## Commit checklist

- [x] Add a diagnostic configuration that suppresses startup native integration calls while preserving a normal release launch when disabled.
- [x] Add a reachable diagnostic screen that invokes startup integrations individually and clearly shows each completed attempt; cover notification handler setup, Siri inbox listeners, StoreKit listeners, widget App Group writes/reload, and HealthKit startup when enabled.
- [x] Add focused tests for normal mode and diagnostic mode call gating; run `npm run check`.
- [x] Regenerate iOS from source, create and upload TestFlight build `1.0.0 (3)`, and verify App Store Connect processing.
- [x] Ask the owner to install the diagnostic build and test each integration individually; record the crashing call and device/iOS details here.
- [ ] Fix the identified startup failure, remove or safely retain the diagnostic path according to results, create a replacement TestFlight build, and verify the owner can launch it.
- [ ] Update affected living docs (`docs/known-limitations.md`, `docs/screens.md`, `README.md`) in the same commit as the final fix.
