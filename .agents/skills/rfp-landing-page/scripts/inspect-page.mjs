#!/usr/bin/env node
/**
 * Looks at an RFP landing page the way a reviewer does: screenshots at a
 * desktop and a phone size, and a count of what is on it.
 *
 *   node .agents/skills/rfp-landing-page/scripts/inspect-page.mjs <url> [--out <dir>] [--name <name>] [--reduced-motion]
 *
 * It writes, into <dir> (default: ./rfp-page-inspect):
 *   <name>-desktop-hero.png, <name>-phone-hero.png   the first screen
 *   <name>-desktop-sheet-N.png, <name>-phone-sheet-N.png   the whole page, a screen at a time, in order
 *   <name>-report.json   sections, word counts, pictures, and what the skill's copy rules flag
 * and prints a summary. `--reduced-motion` takes the same pictures as a
 * visitor who asked for less motion sees them.
 *
 * The dev server must be running. Nothing here signs in or writes.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const flag = (name) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
};
const url = args.find((a) => /^https?:\/\//.test(a));
if (!url) {
  console.error('Usage: inspect-page.mjs <url> [--out <dir>] [--name <name>] [--reduced-motion]');
  process.exit(1);
}
const reduced = args.includes('--reduced-motion');
const outDir = path.resolve(flag('--out') ?? 'rfp-page-inspect');
const name =
  (flag('--name') ?? (new URL(url).pathname.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'page')) +
  (reduced ? '-still' : '');

const SIZES = {
  desktop: {
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    sheet: { cols: 2, rows: 3, scale: 0.5 },
  },
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    sheet: { cols: 5, rows: 2, scale: 0.68 },
  },
};
const MAX_SCREENS = 60;

/** What is on the page, counted in the browser. */
function audit() {
  const words = (s) => (s.trim().match(/\S+/g) || []).length;
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const main = document.querySelector('main') ?? document.body;
  const moving = new Set(
    document
      .getAnimations()
      .map((a) => a.effect?.target)
      .filter(Boolean)
  );
  // A picture is a canvas, a drawing or an image wide enough not to be an icon, a logo or a face.
  const isPicture = (el) => {
    const width = el.getBoundingClientRect().width;
    if (el.tagName === 'CANVAS') return true;
    if (el.tagName === 'IMG') return width >= 96 && !/logo|beaker/i.test(el.src);
    return !el.classList.contains('lucide') && width >= 40;
  };
  const moves = (el) => el.tagName === 'CANVAS' || [...moving].some((t) => el.contains(t));

  const blocks = [...main.querySelectorAll('section, footer')].filter(
    (el) => !el.parentElement.closest('section')
  );
  const sections = blocks.map((el) => {
    const head = el.querySelector('h1, h2');
    const pictures = [...el.querySelectorAll('svg, canvas, img')].filter(
      (p) => shown(p) && isPicture(p)
    );
    // Anything a reader sees before the section's headline is a label over it.
    const beforeHead = [];
    if (head) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (head.contains(node)) break;
        const text = node.textContent.trim();
        const parent = node.parentElement;
        if (!text || !parent || !shown(parent)) continue;
        if (parent.closest('header, nav, .sr-only, [aria-hidden="true"]')) continue;
        beforeHead.push(text);
      }
    }
    return {
      heading: head ? head.innerText.replace(/\s+/g, ' ').trim() : `(${el.tagName.toLowerCase()})`,
      words: words(el.innerText),
      items: el.querySelectorAll('h3, h4').length,
      pictures: pictures.length,
      movingPictures: pictures.filter(moves).length,
      textBeforeHeadline: beforeHead,
    };
  });

  // The three small lines every page has: the box's tax line, the date under
  // ResearchHub's totals, and the footer.
  const EXPECTED_SMALL =
    /^Tax deductible on qualifying contributions$|^As of |hosted on ResearchHub\.$/;
  const small = [];
  const upper = [];
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.replace(/\s+/g, ' ').trim();
    const parent = node.parentElement;
    if (!text || !parent || !shown(parent) || parent.closest('svg, .sr-only')) continue;
    const cs = getComputedStyle(parent);
    const size = parseFloat(cs.fontSize);
    if (size < 13 && words(text) >= 4 && !EXPECTED_SMALL.test(text))
      small.push({ px: size, text: text.slice(0, 140) });
    if (cs.textTransform === 'uppercase') upper.push(text.slice(0, 80));
  }

  const hero = blocks[0];
  const h1 = main.querySelector('h1');
  const heroLead = h1
    ? [...(hero ?? main).querySelectorAll('p')].find((p) => words(p.innerText) > 8)
    : null;
  const outside = [...main.querySelectorAll('a[href]')]
    .filter((a) => {
      try {
        const to = new URL(a.href);
        return (
          /^https?:$/.test(to.protocol) &&
          to.origin !== location.origin &&
          !/(^|\.)researchhub\.com$/.test(to.hostname)
        );
      } catch {
        return false;
      }
    })
    .map((a) => ({ text: a.innerText.trim().slice(0, 60), href: a.href }));

  const todo = [];
  const todoWalker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let node = todoWalker.nextNode(); node; node = todoWalker.nextNode()) {
    if (/\bTODO\b/.test(node.textContent)) todo.push(node.textContent.trim().slice(0, 80));
  }

  return {
    starter: {
      identity: getComputedStyle(main).getPropertyValue('--rfp-starter-identity').trim() !== '',
      pictures: main.querySelectorAll('[data-starter-picture]').length,
      todoText: todo,
    },
    title: document.title,
    h1: h1 ? h1.innerText.replace(/\s+/g, ' ').trim() : null,
    h1Words: h1 ? words(h1.innerText) : 0,
    heroLeadWords: heroLead ? words(heroLead.innerText) : 0,
    heroButtons: hero
      ? [...hero.querySelectorAll('button, a')]
          .map((b) => b.innerText.replace(/\s+/g, ' ').trim())
          .filter(Boolean)
      : [],
    totalWords: words(main.innerText),
    sections,
    faqCount: main.querySelectorAll('details').length,
    amountsInText: [
      ...new Set(
        (main.innerText.match(/\$\s?\d[\d,.]*\s?(?:k|K|M|million|billion)?/g) ?? []).map((a) =>
          a.trim()
        )
      ),
    ],
    linksOffSite: outside,
    smallText: small,
    uppercaseLabels: [...new Set(upper)],
  };
}

/** The bar pinned to the bottom once the hero has scrolled away, if there is one. */
function dock() {
  const bars = [...document.querySelectorAll('body *')].filter((el) => {
    const cs = getComputedStyle(el);
    if (cs.position !== 'sticky' && cs.position !== 'fixed') return false;
    const r = el.getBoundingClientRect();
    return (
      r.height > 30 &&
      r.height < 240 &&
      r.bottom > innerHeight - 60 &&
      r.top > innerHeight * 0.5 &&
      Number(cs.opacity) > 0.5
    );
  });
  const bar = bars[0];
  return bar
    ? { present: true, text: bar.innerText.replace(/\s+/g, ' ').trim().slice(0, 200) }
    : { present: false };
}

function overflow() {
  const wide = document.documentElement.scrollWidth > innerWidth + 1;
  if (!wide) return { scrollsSideways: false };
  const culprits = [...document.querySelectorAll('body *')]
    .filter(
      (el) =>
        el.getBoundingClientRect().right > innerWidth + 1 &&
        getComputedStyle(el).position !== 'fixed'
    )
    .slice(0, 5)
    .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`);
  return { scrollsSideways: true, culprits };
}

async function sheets(browser, tiles, size, label) {
  const { cols, rows, scale } = size.sheet;
  const w = Math.round(size.viewport.width * scale);
  const h = Math.round(size.viewport.height * scale);
  const per = cols * rows;
  const out = [];
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (let i = 0; i * per < tiles.length; i++) {
    const group = tiles.slice(i * per, (i + 1) * per);
    const html = `<!doctype html><body style="margin:0;background:#888;display:grid;gap:6px;padding:6px;grid-template-columns:repeat(${cols},${w}px);width:max-content">${group
      .map(
        (t) => `<img src="${pathToFileURL(t)}" width="${w}" height="${h}" style="display:block">`
      )
      .join('')}</body>`;
    const htmlPath = path.join(outDir, `.${name}-${label}-sheet.html`);
    await writeFile(htmlPath, html);
    await page.goto(pathToFileURL(htmlPath).href);
    const file = path.join(outDir, `${name}-${label}-sheet-${i + 1}.png`);
    await page.locator('body').screenshot({ path: file });
    await rm(htmlPath);
    out.push(file);
  }
  await page.close();
  return out;
}

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
const report = { url, reducedMotion: reduced, files: [] };
const errors = [];

for (const [label, size] of Object.entries(SIZES)) {
  const { sheet: _sheet, ...contextOptions } = size;
  const context = await browser.newContext({
    ...contextOptions,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  page.on(
    'console',
    (m) => m.type() === 'error' && errors.push(`${label}: ${m.text().slice(0, 300)}`)
  );
  page.on('pageerror', (e) => errors.push(`${label}: ${String(e).slice(0, 300)}`));
  await page.goto(url, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForTimeout(3500);

  const heroFile = path.join(outDir, `${name}-${label}-hero.png`);
  await page.screenshot({ path: heroFile });
  report.files.push(heroFile);

  // Once down the page first, so everything that plays when it scrolls in has
  // played and settled before any screen is pictured.
  for (let i = 0; i < MAX_SCREENS; i++) {
    const done = await page.evaluate((step) => {
      scrollBy({ top: step, behavior: 'instant' });
      return scrollY >= document.documentElement.scrollHeight - innerHeight - 1;
    }, size.viewport.height * 0.8);
    await page.waitForTimeout(250);
    if (done) break;
  }
  await page.waitForTimeout(3000);

  const tiles = [];
  for (let i = 0; i < MAX_SCREENS; i++) {
    const y = i * size.viewport.height;
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    if (i > 0 && y > max + size.viewport.height - 1) break;
    await page.evaluate(
      (top) => scrollTo({ top, behavior: 'instant' }),
      Math.min(y, Math.max(0, max))
    );
    await page.waitForTimeout(500);
    const tile = path.join(outDir, `.${name}-${label}-tile-${String(i).padStart(2, '0')}.png`);
    await page.screenshot({ path: tile });
    tiles.push(tile);
    if (i === 2) report[`${label}Dock`] = await page.evaluate(dock);
    if (y >= max) break;
  }
  report.files.push(...(await sheets(browser, tiles, size, label)));
  await Promise.all(tiles.map((t) => rm(t)));
  report[`${label}Screens`] = tiles.length;

  if (label === 'desktop') Object.assign(report, await page.evaluate(audit));
  if (label === 'phone') report.phone = await page.evaluate(overflow);
  await context.close();
}
await browser.close();
report.consoleErrors = [...new Set(errors)];

const reportFile = path.join(outDir, `${name}-report.json`);
await writeFile(reportFile, JSON.stringify(report, null, 2));

const line = (k, v) => console.log(`${k.padEnd(26)} ${v}`);
console.log(`\n${report.title}\n${url}\n`);
line('Headline', `${report.h1} (${report.h1Words} words)`);
line('Hero paragraph', `${report.heroLeadWords} words`);
line('Words on the page', report.totalWords);
line('Screens', `${report.desktopScreens} desktop, ${report.phoneScreens} phone`);
line('FAQ entries', report.faqCount);
line(
  'Bar pinned at the bottom',
  `${report.desktopDock?.present ? 'yes' : 'NO'} desktop, ${report.phoneDock?.present ? 'yes' : 'NO'} phone`
);
line(
  'Phone scrolls sideways',
  report.phone.scrollsSideways ? `YES: ${report.phone.culprits.join(', ')}` : 'no'
);
console.log('\nSection'.padEnd(52) + 'words  items  pictures (moving)');
for (const s of report.sections) {
  console.log(
    `${s.heading.slice(0, 48).padEnd(51)} ${String(s.words).padStart(5)}  ${String(s.items).padStart(5)}  ${s.pictures} (${s.movingPictures})`
  );
}
const left = [
  report.starter.identity && 'the starter identity (grey ground, no faces)',
  report.starter.pictures > 0 && `${report.starter.pictures} pictures not drawn`,
  report.starter.todoText.length > 0 && `${report.starter.todoText.length} TODO texts`,
].filter(Boolean);
if (left.length) console.log(`\nSTILL THE STARTER: ${left.join('; ')}`);
const flags = [
  [
    'Text above a section headline',
    report.sections.flatMap((s) =>
      s.textBeforeHeadline.map((t) => `${s.heading.slice(0, 30)}: “${t.slice(0, 60)}”`)
    ),
  ],
  [
    'Small print (under 13px, four words or more)',
    report.smallText.map((t) => `${t.px}px “${t.text}”`),
  ],
  ['Uppercase labels', report.uppercaseLabels.map((t) => `“${t}”`)],
  ['Links off the site', report.linksOffSite.map((l) => `${l.text || '(no text)'} → ${l.href}`)],
  [
    'Dollar amounts on the page (each must come from the live RFP or TRACK_RECORD, none typed)',
    report.amountsInText,
  ],
  ['Console errors', report.consoleErrors],
];
for (const [title, list] of flags) {
  console.log(`\n${title}: ${list.length ? '' : 'none'}`);
  for (const item of list.slice(0, 25)) console.log(`  - ${item}`);
  if (list.length > 25) console.log(`  … and ${list.length - 25} more (see the report)`);
}
console.log(`\nReport: ${reportFile}`);
console.log(`Pictures:\n${report.files.map((f) => `  ${f}`).join('\n')}`);
