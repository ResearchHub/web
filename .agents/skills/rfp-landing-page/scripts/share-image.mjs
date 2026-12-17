#!/usr/bin/env node
/**
 * Makes an RFP landing page's share image: the picture X, Telegram, Slack and
 * others show when someone pastes the link.
 *
 *   node .agents/skills/rfp-landing-page/scripts/share-image.mjs <url> [--t <seconds>] [--wait <seconds>] [--hide <css>] [--out <file>]
 *
 * It opens the page at 1200×630 and keeps only the logo, the headline and the
 * hero's figure: the paragraph, the card with the pool and buttons, links and
 * tab bars are hidden, so no amount or status ends up in a picture that never
 * changes. It writes public/<slug>/og.jpg (1200×630), taken at twice the size
 * and scaled down so the type stays sharp.
 *
 * Then pass `image: '/<slug>/og.jpg'` to buildOpenGraphMetadata in the page's
 * layout.tsx, and look at the picture before committing it.
 *
 * `--t` holds the figure at that second of its play, as inspect-page.mjs does.
 * `--wait` is how long the figure gets to draw before the picture (default 4).
 * `--hide` hides more, by CSS selector, when something is left over.
 *
 * The dev server must be running. Nothing here signs in.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const WIDTH = 1200;
const HEIGHT = 630;

const args = process.argv.slice(2);
const flag = (name) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
};
const url = args.find((a) => /^https?:\/\//.test(a));
if (!url) {
  console.error(
    'Usage: share-image.mjs <url> [--t <seconds>] [--wait <seconds>] [--hide <css>] [--out <file>]'
  );
  process.exit(1);
}
const slug = new URL(url).pathname.split('/').filter(Boolean)[0];
const out = path.resolve(flag('--out') ?? path.join('public', slug ?? 'page', 'og.jpg'));
const wait = Number(flag('--wait') ?? 4) * 1000;
const hold = flag('--t');
const extraHide = flag('--hide');

/**
 * Runs in the page. Hides every paragraph, control, link and tab bar on the
 * first screen, each together with whatever box holds it (the card, the
 * header's right side), but never a box that also holds the headline or the
 * home logo.
 */
function keepTitleLogoAndFigure({ height, extra }) {
  const title = document.querySelector('h1');
  if (!title) return 'no h1 on the page';
  const logo = document.querySelector('a[aria-label="ResearchHub home"]');
  const holdsKept = (el) => el.contains(title) || (logo && el.contains(logo));

  const hide = new Set();
  const candidates = document.querySelectorAll(
    'p, button, a, input, select, textarea, nav, [role="tablist"], [role="toolbar"], ul, ol'
  );
  for (const el of candidates) {
    if (title.contains(el) || (logo && (logo.contains(el) || el === logo))) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || r.top >= height || r.bottom <= 0) continue;
    if (holdsKept(el)) continue;
    // Climb to the largest box that still holds neither the headline nor the logo.
    let top = el;
    while (
      top.parentElement &&
      top.parentElement !== document.body &&
      !holdsKept(top.parentElement)
    ) {
      top = top.parentElement;
    }
    // A box this large is the page around the hero, not a part of it.
    const tr = top.getBoundingClientRect();
    hide.add(tr.height > height * 1.5 && top !== el ? el : top);
  }
  if (extra) for (const el of document.querySelectorAll(extra)) hide.add(el);
  // Out of the layout, not just invisible, so the headline settles where the
  // hero centers its text.
  for (const el of hide) el.style.setProperty('display', 'none', 'important');
  return null;
}

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: WIDTH, height: HEIGHT },
  deviceScaleFactor: 2,
});
const page = await context.newPage();
const at = new URL(url);
if (hold != null) at.searchParams.set(`${slug}-t`, hold);
await page.goto(at.href, { waitUntil: 'load', timeout: 240_000 });
// The dev server's badge, and toasts or banners that are not the page.
await page.addStyleTag({
  content: 'nextjs-portal, [data-sonner-toaster], [role="status"] { display: none !important; }',
});
await page.waitForTimeout(wait);
const problem = await page.evaluate(keepTitleLogoAndFigure, { height: HEIGHT, extra: extraHide });
if (problem) {
  console.error(`Could not make the picture: ${problem}.`);
  await browser.close();
  process.exit(1);
}
await page.waitForTimeout(300);
const shot = await page.screenshot({ type: 'png' });
await browser.close();

await mkdir(path.dirname(out), { recursive: true });
await sharp(shot).resize(WIDTH, HEIGHT).jpeg({ quality: 86, mozjpeg: true }).toFile(out);
console.log(`Wrote ${path.relative(process.cwd(), out)} (${WIDTH}×${HEIGHT}).`);
console.log(`In layout.tsx: image: '/${slug}/og.jpg'`);
