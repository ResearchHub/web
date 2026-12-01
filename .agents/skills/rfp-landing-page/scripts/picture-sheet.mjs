#!/usr/bin/env node
/**
 * Shows a page's small pictures on their own, large enough to judge a
 * drawing by, without the dev server.
 *
 *   node .agents/skills/rfp-landing-page/scripts/picture-sheet.mjs <slug> [--out <dir>] [--motion] [--also <Name>:<prop>=<a>,<b>,…]
 *
 * It renders `app/<slug>/components/Pictures.tsx` on the page's own
 * stylesheet: every idea's icon, every item's picture and every timeline
 * step, each with its name under it, and anything else the file exports.
 * It writes `<slug>-pictures.png` as stills (what a reader who asked for
 * less motion sees). With `--motion` it also writes three frames about two
 * seconds apart, `<slug>-pictures-motion-1.png` to `-3.png`: put them side
 * by side to see what each loop does.
 *
 * A picture component of your own that takes a prop is shown once per value
 * with `--also`: `--also OutcomePicture:id=build,fund,treat` renders it
 * three times, with `id` set to each. Repeat `--also` for more components.
 *
 * It takes a few seconds, so run it after every picture you draw. Cover the
 * names: if a picture cannot be read without its name, redraw it.
 *
 * `Pictures.tsx` must import nothing but React and `cn`, so it can be
 * rendered alone. Run this from the repository root.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { transform } from 'sucrase';

const args = process.argv.slice(2);
const outAt = args.indexOf('--out');
// Each `--also Name:prop=a,b` asks for one more component, once per value.
const also = args.flatMap((a, i) => (a === '--also' && args[i + 1] ? [args[i + 1]] : []));
const slug = args.find(
  (a, i) => !a.startsWith('--') && i !== outAt + 1 && args[i - 1] !== '--also'
);
const motion = args.includes('--motion');
const root = process.cwd();
const fail = (message) => {
  console.error(message);
  process.exit(1);
};
if (!slug) fail('Usage: picture-sheet.mjs <slug> [--out <dir>] [--motion]');
const pageDir = path.join(root, 'app', slug);
const picturesPath = path.join(pageDir, 'components/Pictures.tsx');
if (!existsSync(picturesPath))
  fail(`No app/${slug}/components/Pictures.tsx. Run this from the repository root.`);
const outDir = path.resolve(outAt >= 0 ? args[outAt + 1] : 'rfp-page-inspect');

// Compile Pictures.tsx on its own.
let source = await readFile(picturesPath, 'utf8');
source = source.replace(
  /import\s*\{\s*cn\s*\}\s*from\s*'@\/utils\/styles';/,
  "const cn = (...parts) => parts.filter(Boolean).join(' ');"
);
const other = source.match(/^import\s+(?!type\b)[^;]*from\s+'(?!react)([^']+)';/m);
if (other) {
  fail(
    `Pictures.tsx imports from '${other[1]}'. To be rendered alone it may import only React and cn; pass what it needs as props.`
  );
}
const { code } = transform(source, {
  transforms: ['typescript', 'jsx'],
  jsxRuntime: 'automatic',
  production: true,
});
const cache = path.join(root, 'node_modules/.cache/rfp-picture-sheet');
await mkdir(cache, { recursive: true });
const compiled = path.join(cache, `Pictures-${Date.now()}.mjs`);
await writeFile(compiled, code);
const Pictures = await import(pathToFileURL(compiled).href);
await rm(compiled);

// Which pictures the page has, read from its words.
const content = await readFile(path.join(pageDir, 'data/content.ts'), 'utf8');
const block = (name) =>
  content.match(
    new RegExp(`export const ${name}\\b[^=]*=\\s*\\[([\\s\\S]*?)\\n\\](?:\\s*as const)?;`)
  )?.[1] ?? '';
const ideas = [...block('IDEAS').matchAll(/\bid:\s*'([^']+)'/g)].map((m) => m[1]);
const items = [...block('ITEMS').matchAll(/\bn:\s*(\d+)/g)].map((m) => Number(m[1]));
const steps = (block('TIMELINE').match(/\btitle:/g) ?? []).length;

const render = (component, props) => {
  try {
    return renderToStaticMarkup(h(component, props));
  } catch (error) {
    return `<p class="err">${String(error).slice(0, 120)}</p>`;
  }
};
const cell = (width, markup, label) =>
  `<figure style="width:${width}px"><div class="plate">${markup}</div><figcaption>${label}</figcaption></figure>`;
const group = (title, cells) =>
  cells.length
    ? `<h2>${title} (${cells.length})</h2><div class="cells">${cells.join('')}</div>`
    : '';

const known = new Set(['PictureDefs', 'IdeaIcon', 'ItemPicture', 'TimelineIcon']);
const extras = Object.entries(Pictures).filter(
  ([name, value]) => typeof value === 'function' && /^[A-Z]/.test(name) && !known.has(name)
);
const asked = also.flatMap((spec) => {
  const [name, rest = ''] = spec.split(':');
  const [prop, values = ''] = rest.split('=');
  const component = Pictures[name];
  if (typeof component !== 'function' || !prop) {
    fail(`--also ${spec}: expected <Name>:<prop>=<a>,<b> with Name exported by Pictures.tsx.`);
  }
  return values.split(',').map((value) => ({
    name,
    label: `${name} ${prop}=${value}`,
    component,
    props: { [prop]: /^\d+$/.test(value) ? Number(value) : value },
  }));
});
const askedNames = new Set(asked.map((a) => a.name));

const body = [
  Pictures.IdeaIcon &&
    group(
      'The row',
      ideas.map((id, n) =>
        cell(170, `<div style="--n:${n}">${render(Pictures.IdeaIcon, { id })}</div>`, id)
      )
    ),
  Pictures.ItemPicture &&
    group(
      'The list',
      items.map((n) => cell(440, render(Pictures.ItemPicture, { n }), `item ${n}`))
    ),
  Pictures.TimelineIcon &&
    group(
      'The timeline',
      Array.from({ length: steps }, (_, step) =>
        cell(170, render(Pictures.TimelineIcon, { step }), `step ${step + 1}`)
      )
    ),
  group(
    'Asked for with --also',
    asked.map((a) => cell(300, render(a.component, a.props), a.label))
  ),
  group(
    'Also exported (rendered with no props; use --also for one that takes a prop)',
    extras
      .filter(([name]) => !askedNames.has(name))
      .map(([name, component]) => cell(300, render(component, {}), name))
  ),
]
  .filter(Boolean)
  .join('');

const cssPath = path.join(pageDir, `${slug}.css`);
const css = existsSync(cssPath) ? await readFile(cssPath, 'utf8') : '';
// The plate a list picture sits on is the page's raised surface.
const surface = css.match(/--([a-z]{2,3})-ground-2\s*:/)?.[1];
const plate = surface ? `var(--${surface}-ground-2)` : 'rgb(127 127 127 / 0.08)';
const html = `<!doctype html><meta charset="utf-8"><style>${css}
body { margin: 0; }
main { padding: 28px; min-height: 100vh; }
h2 { font: 600 13px system-ui; margin: 26px 0 12px; opacity: 0.6; }
h2:first-of-type { margin-top: 0; }
.cells { display: flex; flex-wrap: wrap; gap: 18px; align-items: flex-start; }
figure { margin: 0; }
.plate { border-radius: 18px; padding: 22px 26px; background: ${plate}; outline: 1px solid rgb(127 127 127 / 0.2); }
.plate svg { display: block; width: 100% !important; height: auto !important; }
figcaption { font: 12px ui-monospace, monospace; margin-top: 6px; opacity: 0.6; }
.err { font: 12px ui-monospace, monospace; color: #c00; }
</style><main class="${slug}">${Pictures.PictureDefs ? render(Pictures.PictureDefs, {}) : ''}${body}</main>`;

await mkdir(outDir, { recursive: true });
const htmlPath = path.join(outDir, `.${slug}-pictures.html`);
await writeFile(htmlPath, html);

const browser = await chromium.launch();
const files = [];
async function shoot(file, reducedMotion, waits) {
  const context = await browser.newContext({
    viewport: { width: 1480, height: 900 },
    deviceScaleFactor: 1.5,
    reducedMotion,
  });
  const page = await context.newPage();
  await page.goto(pathToFileURL(htmlPath).href);
  for (const [i, wait] of waits.entries()) {
    await page.waitForTimeout(wait);
    const out = path.join(outDir, waits.length > 1 ? file.replace('.png', `-${i + 1}.png`) : file);
    await page.screenshot({ path: out, fullPage: true });
    files.push(out);
  }
  await context.close();
}
await shoot(`${slug}-pictures.png`, 'reduce', [300]);
if (motion) await shoot(`${slug}-pictures-motion.png`, 'no-preference', [900, 2000, 2000]);
await browser.close();
await rm(htmlPath);

const placeholders = (html.match(/data-starter-picture/g) ?? []).length;
console.log(
  `${ideas.length} idea icons, ${items.length} item pictures, ${steps} timeline icons${extras.length ? `, ${extras.length} more` : ''}.` +
    (placeholders ? ` ${placeholders} are still the starter's placeholder.` : '')
);
console.log(files.map((f) => `  ${f}`).join('\n'));
