#!/usr/bin/env node
// Renders the App Store images from slides.html with headless Chrome.
//   node store/screenshots/render.mjs            (all locales, all slides)
//   node store/screenshots/render.mjs es 3       (one locale, one slide)
// Output: store/screenshots/out/<locale>/NN-name.png, 1320 × 2868, RGB (no
// alpha, as App Store Connect requires). Set CHROME to override the browser.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const W = 1320;
const H = 2868;

const SLIDES = ['today', 'progress', 'levels', 'checklist', 'widgets', 'day-end', 'share'];
const LOCALES = { en: 'en-US', es: 'es-MX' }; // es-ES uploads the es-MX files

const chrome =
  process.env.CHROME ??
  [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find((p) => existsSync(p));
if (!chrome) {
  console.error('Chrome not found; set CHROME=/path/to/chrome');
  process.exit(1);
}

function pngInfo(file) {
  const b = readFileSync(file);
  // IHDR: width @16, height @20, color type @25 (2 = RGB, 6 = RGBA).
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), colorType: b[25] };
}

const [onlyLang, onlySlide] = process.argv.slice(2);
let failed = false;

for (const [lang, locale] of Object.entries(LOCALES)) {
  if (onlyLang && onlyLang !== lang) continue;
  const outDir = join(here, 'out', locale);
  mkdirSync(outDir, { recursive: true });
  SLIDES.forEach((name, i) => {
    const n = i + 1;
    if (onlySlide && Number(onlySlide) !== n) return;
    const file = join(outDir, `${String(n).padStart(2, '0')}-${name}.png`);
    const url = `${pathToFileURL(join(here, 'slides.html')).href}?slide=${n}&lang=${lang}`;
    execFileSync(
      chrome,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        `--window-size=${W},${H}`,
        '--virtual-time-budget=4000',
        '--allow-file-access-from-files',
        `--screenshot=${file}`,
        url,
      ],
      { stdio: 'ignore' },
    );
    const info = pngInfo(file);
    const ok = info.width === W && info.height === H && info.colorType === 2;
    if (!ok) failed = true;
    console.log(
      `${ok ? 'ok  ' : 'FAIL'} ${locale}/${file.split('/').pop()}  ${info.width}×${info.height} ${info.colorType === 2 ? 'RGB' : `color type ${info.colorType} (alpha?)`}`,
    );
  });
}

process.exit(failed ? 1 : 0);
