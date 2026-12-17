#!/usr/bin/env node
/**
 * Looks at an RFP landing page the way a reviewer does: screenshots at a
 * desktop and a phone size, and a count of what is on it.
 *
 *   node .agents/skills/rfp-landing-page/scripts/inspect-page.mjs <url> [--out <dir>] [--name <name>] [--reduced-motion]
 *   node .agents/skills/rfp-landing-page/scripts/inspect-page.mjs <url> --hero [--t 2,6,12] [--out <dir>]
 *
 * It writes, into <dir> (default: ./rfp-page-inspect):
 *   <name>-desktop-hero.png, <name>-phone-hero.png   the first screen
 *   <name>-desktop-sheet-N.png, <name>-phone-sheet-N.png   the whole page, a screen at a time, in order
 *   <name>-report.json   sections, word counts, pictures, and what the skill's copy rules flag
 * and prints a summary. `--reduced-motion` takes the same pictures as a
 * visitor who asked for less motion sees them.
 *
 * `--hero` is the quick look while the hero's figure is being built: only
 * the first screen, at 1440, 1024 and 390 wide, in a few seconds. With
 * `--t` the figure is held at each of those seconds of its play.
 *
 * The dev server must be running. Nothing here signs in or writes. To judge
 * the small pictures themselves, use picture-sheet.mjs: these sheets show
 * the page, and a picture on them is too small to judge a drawing by.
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
  const isReferences = (heading) => /^(references|sources)$/i.test(heading.trim());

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
        // The hero's "Backed by" line is the one thing the format puts above a headline.
        if (parent.closest('header, nav, .sr-only, [aria-hidden="true"], [data-rfp-backed-by]'))
          continue;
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

  // The small lines every page may have: the box's tax line, a raise's two
  // phases, and the date under ResearchHub's totals. The footer is skipped whole.
  const EXPECTED_SMALL = /^Tax deductible on qualifying contributions$|^As of |^Phase \d - /;
  const small = [];
  const upper = [];
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.replace(/\s+/g, ' ').trim();
    const parent = node.parentElement;
    if (!text || !parent || !shown(parent)) continue;
    // Words inside a picture belong to the picture; the footer is the page's one small line.
    if (parent.closest('svg, .sr-only, [role="img"], [aria-hidden="true"], footer')) continue;
    const cs = getComputedStyle(parent);
    const size = parseFloat(cs.fontSize);
    if (size < 13 && words(text) >= 4 && !EXPECTED_SMALL.test(text)) {
      small.push({ px: size, text: text.slice(0, 140) });
    }
    // An uppercase label is nearly always a label over something. Numerals
    // and the References heading are not.
    if (cs.textTransform === 'uppercase' && /[a-z]/i.test(text) && !parent.closest('h1, h2')) {
      upper.push(text.slice(0, 80));
    }
  }

  const todo = [];
  const todoWalker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let node = todoWalker.nextNode(); node; node = todoWalker.nextNode()) {
    if (/\bTODO\b|\b2099\b/.test(node.textContent)) {
      todo.push(node.textContent.trim().slice(0, 80));
    }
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
    .map((a) => {
      const head = a.closest('section')?.querySelector('h1, h2');
      return {
        text: a.innerText.trim().slice(0, 60),
        href: a.href,
        inReferences: head ? isReferences(head.innerText) : false,
      };
    });

  // FAQ answers are closed, so they are not in what a reader sees at first;
  // count them apart, and look in them for typed amounts.
  const answers = [...main.querySelectorAll('details')]
    .map((d) =>
      [...d.children]
        .filter((c) => c.tagName !== 'SUMMARY')
        .map((c) => c.textContent)
        .join(' ')
    )
    .join(' ');
  const references = sections
    .filter((s) => isReferences(s.heading))
    .reduce((n, s) => n + s.words, 0);
  const total = words(main.innerText);
  const amounts = `${main.innerText} ${answers}`.match(
    /\$\s?\d[\d,]*(?:\.\d+)?\s?(?:k|K|M|B|bn|million|billion)?\b/g
  );

  return {
    starter: {
      identity: getComputedStyle(main).getPropertyValue('--rfp-starter-identity').trim() !== '',
      pictures: main.querySelectorAll('[data-starter-picture]').length,
      todoText: todo,
    },
    rfpLoaded: hero ? !/Opening soon/.test(hero.innerText) : false,
    title: document.title,
    h1: h1 ? h1.innerText.replace(/\s+/g, ' ').trim() : null,
    h1Words: h1 ? words(h1.innerText) : 0,
    heroLeadWords: heroLead ? words(heroLead.innerText) : 0,
    heroButtons: hero
      ? [...hero.querySelectorAll('button, a')]
          .map((b) => b.innerText.replace(/\s+/g, ' ').trim())
          .filter(Boolean)
      : [],
    totalWords: total,
    wordsWithoutReferences: total - references,
    faqAnswerWords: words(answers),
    sections,
    faqCount: main.querySelectorAll('details').length,
    amountsInText: [...new Set((amounts ?? []).map((a) => a.trim()))],
    linksOffSite: outside.filter((l) => !l.inReferences),
    linksInReferences: outside.filter((l) => l.inReferences).length,
    smallText: small,
    uppercaseLabels: [...new Set(upper)],
  };
}

/**
 * The bar pinned to the bottom once the hero has scrolled away, if there is
 * one. With the tabs, the pinned element has no height of its own on wide
 * screens (so the activity beside the call runs to the bottom); its shown
 * bar is then the one measured. Only bars on the screen count: the activity
 * column's own sticky rows wait below it until the call scrolls up.
 */
function dock() {
  const bars = [...document.querySelectorAll('body *')].filter((el) => {
    const cs = getComputedStyle(el);
    if (cs.position !== 'sticky' && cs.position !== 'fixed') return false;
    let r = el.getBoundingClientRect();
    if (r.height < 1) {
      const shown = [...el.children].find((c) => c.getClientRects().length > 0);
      if (shown) r = shown.getBoundingClientRect();
    }
    return (
      r.height > 30 &&
      r.height < 240 &&
      r.bottom > innerHeight - 60 &&
      r.bottom < innerHeight + 4 &&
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

/** Opens the page, waiting out a first compile: a dev server can take minutes on a busy machine. */
async function open(page) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await page.goto(url, { waitUntil: 'load', timeout: 240_000 });
      return;
    } catch (error) {
      if (attempt === 3) {
        console.error(
          `The page did not load after three tries (${String(error).split('\n')[0]}). Is the dev server running, and still compiling?`
        );
        process.exit(1);
      }
      console.error(`Still waiting for ${url} (try ${attempt} of 3)…`);
    }
  }
}

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();

const HERO_SIZES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  // The width where the text column and the figure have the least room.
  tablet: { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 },
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
};
const holdParam = `${new URL(url).pathname.split('/').filter(Boolean)[0] ?? 'page'}-t`;

/** The first screen at one size; with `t`, the hero's figure held at that second of its play. */
async function heroShot(label, t) {
  const context = await browser.newContext({
    ...HERO_SIZES[label],
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  const at = new URL(url);
  if (t != null) at.searchParams.set(holdParam, String(t));
  await page.goto(at.href, { waitUntil: 'load', timeout: 240_000 });
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.waitForTimeout(t != null ? 1800 : 3500);
  const file = path.join(outDir, `${name}-${label}-hero${t != null ? `-t${t}` : ''}.png`);
  await page.screenshot({ path: file });
  await context.close();
  return file;
}

if (args.includes('--hero')) {
  const times = (flag('--t') ?? '').split(',').filter((t) => /^\d+(\.\d+)?$/.test(t));
  const files = [];
  for (const label of Object.keys(HERO_SIZES)) {
    for (const t of times.length ? times : [null]) files.push(await heroShot(label, t));
  }
  await browser.close();
  console.log(
    `The first screen at three widths${times.length ? `, held at ${times.join(', ')} s` : ''}:\n${files.map((f) => `  ${f}`).join('\n')}`
  );
  process.exit(0);
}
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
  await open(page);
  // The dev server's own badge sits over the bar's first button in every picture.
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.waitForTimeout(3500);

  const heroFile = path.join(outDir, `${name}-${label}-hero.png`);
  await page.screenshot({ path: heroFile });
  report.files.push(heroFile);
  report[`${label}DockAtLoad`] = await page.evaluate(dock);
  if (label === 'phone') {
    // The hero's first worded button (the back arrow and the menu have none).
    report.phoneFirstButtonOnFirstScreen = await page.evaluate(() => {
      const hero = document.querySelector('main section');
      const button = [...(hero?.querySelectorAll('button') ?? [])].find(
        (b) => b.innerText.trim().length > 0
      );
      return button ? button.getBoundingClientRect().top < innerHeight + 140 : false;
    });
    report.phoneHeadlineLines = await page.evaluate(() => {
      const h1 = document.querySelector('main h1');
      if (!h1) return 0;
      return Math.round(
        h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)
      );
    });
  }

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
    // Back at the top after a trip to the foot of the page: the bar must be gone again.
    if (i === 0) report[`${label}DockBackAtTop`] = await page.evaluate(dock);
    if (i === 2) report[`${label}Dock`] = await page.evaluate(dock);
    if (y >= max) break;
  }
  report.files.push(...(await sheets(browser, tiles, size, label)));
  await Promise.all(tiles.map((t) => rm(t)));
  report[`${label}Screens`] = tiles.length;

  if (label === 'desktop') Object.assign(report, await page.evaluate(audit));
  if (label === 'phone') {
    report.phone = await page.evaluate(overflow);
    report.phoneRfpLoaded = await page.evaluate(
      () => !/Opening soon/.test(document.querySelector('main section')?.innerText ?? '')
    );
  }
  await context.close();
}
// The first screen once more at 1024 wide, where text and figure are closest.
report.files.push(await heroShot('tablet', null));
await browser.close();
report.consoleErrors = [...new Set(errors)];

const reportFile = path.join(outDir, `${name}-report.json`);
await writeFile(reportFile, JSON.stringify(report, null, 2));

const line = (k, v) => console.log(`${k.padEnd(26)} ${v}`);
const yes = (ok) => (ok ? 'yes' : 'NO');
console.log(`\n${report.title}\n${url}\n`);
line(
  'Live RFP',
  report.rfpLoaded && report.phoneRfpLoaded
    ? 'loaded'
    : 'NOT LOADED at one or both sizes: the box says "Opening soon". Without an RFP that is right; with one, the API did not answer, so run this again.'
);
line('Headline', `${report.h1} (${report.h1Words} words)`);
line('Hero paragraph', `${report.heroLeadWords} words`);
line(
  'Words on the page',
  `${report.wordsWithoutReferences} without references (${report.totalWords} with), and ${report.faqAnswerWords} more in the closed FAQ answers`
);
line('Screens', `${report.desktopScreens} desktop, ${report.phoneScreens} phone`);
line('FAQ entries', report.faqCount);
line(
  'Bar pinned at the bottom',
  `${yes(report.desktopDock?.present)} desktop, ${yes(report.phoneDock?.present)} phone` +
    (report.phoneDockAtLoad?.present || report.desktopDockAtLoad?.present
      ? '; ALREADY SHOWING ON THE FIRST SCREEN, over the hero'
      : '') +
    (report.phoneDockBackAtTop?.present || report.desktopDockBackAtTop?.present
      ? '; STILL SHOWING AFTER SCROLLING BACK TO THE TOP'
      : '')
);
line(
  'Phone, first screen',
  report.phoneFirstButtonOnFirstScreen
    ? 'the hero’s buttons are on it, or a short scroll under it'
    : 'THE HERO’S BUTTONS ARE WELL BELOW IT: shorten the paragraph or the headline'
);
line(
  'Phone, headline',
  `${report.phoneHeadlineLines} lines${report.phoneHeadlineLines > 3 ? ': MORE THAN THREE, so it pushes the box down' : ''}`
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

// Each of these is a place to look, not a verdict: its title says what is fine.
const flags = [
  [
    'Text above a section headline (a headline is its section’s only title; the hero’s “Backed by” line is fine and not listed)',
    report.sections.flatMap((s) =>
      s.textBeforeHeadline.map((t) => `${s.heading.slice(0, 30)}: “${t.slice(0, 60)}”`)
    ),
  ],
  [
    'Small print: under 13px, four words or more, outside pictures and the footer',
    report.smallText.map((t) => `${t.px}px “${t.text}”`),
  ],
  [
    'Uppercase labels outside pictures (usually a label over something)',
    report.uppercaseLabels.map((t) => `“${t}”`),
  ],
  [
    `Links off the site, outside References (${report.linksInReferences} more are references, which is fine). A booking link is fine; the funder’s own site is not`,
    report.linksOffSite.map((l) => `${l.text || '(no text)'} → ${l.href}`),
  ],
  [
    'Dollar amounts on the page. Fine: the live RFP’s, ResearchHub’s totals, a raise’s goal from rfp.ts, the call’s own award size, a sourced figure. Not fine: what has been raised or what the funder put up, typed in',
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
