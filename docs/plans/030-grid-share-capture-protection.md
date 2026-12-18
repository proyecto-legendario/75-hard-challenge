# 030 — Grid share capture protection

status: in-progress

## Goal

Block screenshots and screen recordings of the entire grid Share modal on iPhone, including the preview, design tabs, and customization controls. Use a short button label that describes what the purchase unlocks.

## Scope

- Apply capture protection to the grid Share modal in `src/app/share.tsx` before and after purchase. Cover every grid design and photo background.
- Keep screenshots available on Today, Progress, attempt details, and the free milestone and photo share previews. Keep PNG export available after unlock through the existing `isUnlocked()` gate.
- Update the shared `progress.unlockGridShare` label in both locales. Use “Desbloquea para compartir en redes” in Spanish and “Unlock to share on social media” in English. Check the label wherever it appears.

## Implementation

Use [Expo SDK 58 ScreenCapture](https://docs.expo.dev/versions/v58.0.0/sdk/screen-capture/) for iOS screenshots and screen recordings. Expo applies protection at the app level, so enable it before revealing the grid Share modal and limit its lifetime to when the modal can be seen.

Keep protection active during transitions that expose the modal, including interactive dismissal and presentation of the paywall. Release protection when the modal is gone. Handle rapid navigation and purchase or restore without leaving protection active on other screens. If the native module cannot enable protection, hide the real grid and provide a path to purchase or export according to the existing entitlement.

## Commit checklist

- [x] Add capture protection and localized copy. Update the affected living docs in the same commit.
- [x] Run `npm run check` and build the iOS app and widget with the native dependency.
- [ ] On a physical iPhone, check screenshots and recordings started before and during the modal, both before and after unlock. Verify that captures omit the whole modal. Cover design changes, photo backgrounds, paywall transitions, and reopening the modal.
- [ ] Verify screenshots on free screens and PNG export after purchase or restore. Verify both labels on a narrow screen and at larger text sizes.
