---
plan: 031-app-store-page
status: in-progress
---

# 031 — App Store page

Prepare everything the App Store product page needs from us, apart from the
build itself: the listing text in English and Spanish and the product-page
images in Hardline's design language.

## What the App Store asks for

- **Text** (App Store Connect, per locale): name (30 characters), subtitle
  (30), keywords (100 bytes, comma-separated), promotional text (170,
  updatable without a release), description (4,000, plain text), What's
  New (not shown for the first version), support URL, privacy policy URL,
  marketing URL (optional), copyright.
- **Images**: up to 10 per locale and device class, PNG or JPEG, **no alpha
  channel**. Hardline is iPhone-only (`supportsTablet: false`), so no iPad
  set is needed. The 6.9" class (1320 × 2868 portrait) is the largest;
  App Store Connect scales it down for smaller iPhones, and only the
  largest required size needs to be uploaded. The first three images show
  in search results, so they carry the pitch.
- **Content rule** (Guideline 2.3.3 and Apple's product-page guide): images
  show the app in use. Captions, backgrounds and device frames are allowed
  around real app UI.
- **Icon**: 1024 × 1024 is taken from the build (plan 028), not uploaded.

## Design

- Source of the copy: `hardline-webpage` (landing headlines, FAQ facts and
  `docs/marketing/aso-listing.md`), corrected to D14: the unlock gates only
  sharing the progress grid; photo and milestone cards are free.
- Images use the Ember language from the landing site and the app: warm
  paper `#F4F2EE` and night `#0B0B0C` canvases, one ember accent, Inter
  700 with tight tracking for headlines, mono `// LABEL` ledger eyebrows,
  slanted day marks and the six-line swoosh from the icon.
- Every image holds a rendered iPhone whose screen is a **real simulator
  capture** of the shipped app (seeded demo attempt, 9:41 status bar),
  so the images stay true to the app.
- Images are HTML templates rendered by headless Chrome at 1320 × 2868
  and flattened to RGB, one set per locale (en-US, es-MX; es-ES reuses
  es-MX). Re-rendering after a UI change is one command.

## Commit checklist

- [x] Write the plan.
- [x] Add the bilingual listing text with verified character counts.
- [x] Capture the in-app screens from the simulator in English and Spanish.
- [x] Add the image templates and the render script; render both locales.
- [x] Update the affected living docs (`docs/app-store.md`, `README.md`,
      `AGENTS.md`) in the same commit as the work.
