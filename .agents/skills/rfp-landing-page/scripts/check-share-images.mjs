#!/usr/bin/env node
/**
 * Checks that every RFP landing page open to search has its own share image,
 * so a pasted link never falls back to the plain generated card.
 *
 *   node .agents/skills/rfp-landing-page/scripts/check-share-images.mjs
 *
 * An RFP landing page is a folder under app/ with data/rfp.ts. One whose
 * layout.tsx still says `index: false` is not launched and is skipped. Every
 * other must pass `image: '/<slug>/og.jpg'` (or another path) in layout.tsx,
 * and that file must be in public/. Make a missing one with share-image.mjs.
 * Exits 1 when any page fails.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const appDir = path.join(root, 'app');
const failures = [];
const passed = [];
let skipped = 0;

for (const slug of readdirSync(appDir).sort()) {
  const dir = path.join(appDir, slug);
  if (!existsSync(path.join(dir, 'data', 'rfp.ts'))) continue;
  const layoutFile = path.join(dir, 'layout.tsx');
  if (!existsSync(layoutFile)) continue;
  // Commented-out lines don't count: a page waiting for launch keeps its
  // image line commented.
  const layout = readFileSync(layoutFile, 'utf8')
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
  if (/index:\s*false/.test(layout)) {
    skipped += 1;
    continue;
  }
  const image = layout.match(/\bimage:\s*['"`]([^'"`]+)['"`]/)?.[1];
  if (!image) {
    failures.push(`${slug}: no share image in layout.tsx. Run share-image.mjs on /${slug}.`);
  } else if (image.startsWith('/') && !existsSync(path.join(root, 'public', image))) {
    failures.push(`${slug}: layout.tsx names ${image}, which is not in public/.`);
  } else {
    passed.push(slug);
  }
}

console.log(`Share images: ${passed.length} ok, ${skipped} not launched yet.`);
if (failures.length) {
  console.error(failures.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}
