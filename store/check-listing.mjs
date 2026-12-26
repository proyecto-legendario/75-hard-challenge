#!/usr/bin/env node
// Checks store/listing.md against App Store Connect field limits.
// Usage: node store/check-listing.mjs   (exits 1 on any violation)
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';

const LIMITS = {
  name: { max: 30 },
  subtitle: { max: 30 },
  keywords: { max: 100, bytes: true },
  promotional: { max: 170 },
  description: { max: 4000 },
  whatsnew: { max: 4000 },
};

const md = readFileSync(new URL('./listing.md', import.meta.url), 'utf8');
const body = md.slice(md.indexOf('<!-- listing:start -->'), md.indexOf('<!-- listing:end -->'));
const fields = {};
for (const m of body.matchAll(/### (\w+) · ([\w-]+)\n\n```\n([\s\S]*?)\n```/g)) {
  fields[`${m[1]}.${m[2]}`] = m[3];
}

let failed = false;
function fail(message) {
  console.log(`FAIL   ${message}`);
  failed = true;
}
const words = (s) =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{N}-]+/u)
    .filter(Boolean);

for (const [key, text] of Object.entries(fields)) {
  const [field, locale] = key.split('.');
  const rule = LIMITS[field];
  if (!rule) continue;
  const len = rule.bytes ? Buffer.byteLength(text, 'utf8') : [...text].length;
  const ok = len <= rule.max;
  if (!ok) failed = true;
  console.log(
    `${ok ? 'ok  ' : 'FAIL'} ${key.padEnd(22)} ${String(len).padStart(4)} / ${rule.max}${rule.bytes ? ' bytes' : ''}`,
  );

  if (field === 'whatsnew' && text !== '') {
    fail(`leave ${key} blank for the first public release`);
  }
  if (['description', 'promotional'].includes(field)) {
    const paidCopy =
      /one(?:-| )time (?:purchase|payment)|optional purchase|restore (?:your )?purchase|unlock(?:s|ed)? (?:sharing|grid)|compra única|(?:pago único|pago opcional)|restaurar (?:tu )?compra/iu;
    if (paidCopy.test(text)) fail(`remove the retired purchase language from ${key}`);
  }

  if (field === 'keywords') {
    const terms = text.split(',');
    const indexed = new Set([
      ...words(fields[`name.${locale}`] ?? ''),
      ...words(fields[`subtitle.${locale}`] ?? ''),
    ]);
    for (const term of terms) {
      if (term !== term.trim()) fail(`keyword "${term}" has surrounding spaces`);
      if (term.trim().length <= 2) fail(`keyword "${term}" is too short`);
      for (const w of words(term)) {
        if (indexed.has(w) && !/^\d+$/.test(w))
          console.log(`warn   keyword word "${w}" repeats the name or subtitle`);
      }
    }
    if (new Set(terms).size !== terms.length) fail('duplicate keyword');
  }
}

const expected = Object.keys(LIMITS).flatMap((f) => [`${f}.en-US`, `${f}.es`]);
for (const key of expected) if (!(key in fields)) fail(`missing ${key}`);

process.exit(failed ? 1 : 0);
