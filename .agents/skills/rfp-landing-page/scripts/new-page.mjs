#!/usr/bin/env node
/**
 * Starts a new RFP landing page from the skill's starter (`assets/page`).
 *
 *   node .agents/skills/rfp-landing-page/scripts/new-page.mjs <slug> --prefix <letters>
 *
 * It writes `app/<slug>/` with the standard layout already wired to the live
 * RFP (hero with its box, the row, the list, how to apply, the timeline,
 * FAQs, About ResearchHub, references, footer and the bar at the bottom),
 * and registers the page in `components/RfpLanding/landings.json` with no
 * production post yet. The words, the identity and every picture are still
 * to do: the starter marks each with TODO.
 *
 * <slug> is the route, one short word (`knots`). --prefix is two or three
 * letters no other page uses for its CSS classes and variables (`kn`).
 * Run it from the repository root.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const starter = path.resolve(here, '../assets/page');
const root = process.cwd();

const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--prefix');
const prefixAt = args.indexOf('--prefix');
const prefix = prefixAt >= 0 ? args[prefixAt + 1] : undefined;

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
if (!slug || !prefix) fail('Usage: new-page.mjs <slug> --prefix <two or three letters>');
if (!/^[a-z][a-z0-9]*$/.test(slug))
  fail('The slug is one lowercase word: letters and digits only.');
if (!/^[a-z]{2,3}$/.test(prefix)) fail('The prefix is two or three lowercase letters.');

const registryPath = path.join(root, 'components/RfpLanding/landings.json');
if (!existsSync(registryPath))
  fail('Run this from the repository root (components/RfpLanding/landings.json not found).');
const target = path.join(root, 'app', slug);
if (existsSync(target)) fail(`app/${slug} already exists.`);

// A prefix is taken when another page's stylesheet already defines variables with it.
for (const dir of await readdir(path.join(root, 'app'), { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const folder = path.join(root, 'app', dir.name);
  for (const file of await readdir(folder)) {
    if (!file.endsWith('.css')) continue;
    const css = await readFile(path.join(folder, file), 'utf8');
    if (new RegExp(`--${prefix}-[a-z]`).test(css)) {
      fail(`The prefix "${prefix}" is already used by app/${dir.name}/${file}. Pick another.`);
    }
  }
}

const Slug = slug.charAt(0).toUpperCase() + slug.slice(1);
const fill = (text) =>
  text
    .replaceAll('__SLUG__', slug.toUpperCase())
    .replaceAll('__Slug__', Slug)
    .replaceAll('__slug__', slug)
    .replaceAll('__p__', prefix);

async function copy(from, to) {
  await mkdir(to, { recursive: true });
  const written = [];
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    if (entry.isDirectory()) {
      written.push(...(await copy(source, path.join(to, entry.name))));
      continue;
    }
    if (!entry.name.endsWith('.tmpl')) continue;
    const out = path.join(to, fill(entry.name.slice(0, -'.tmpl'.length)));
    await writeFile(out, fill(await readFile(source, 'utf8')));
    written.push(path.relative(root, out));
  }
  return written;
}

const written = await copy(starter, target);

// The starter's lines were wrapped for its placeholders; wrap them for the real names.
const prettier = path.join(root, 'node_modules/.bin/prettier');
if (existsSync(prettier)) {
  spawnSync(prettier, ['--write', '--log-level', 'warn', target], { stdio: 'inherit' });
}

const registry = JSON.parse(await readFile(registryPath, 'utf8'));
const envVar = `${slug.toUpperCase()}_RFP_POST_ID`;
if (!registry.some((entry) => entry.slug === slug)) {
  registry.push({ slug, envVar, productionPostId: null });
  await writeFile(registryPath, `${JSON.stringify(registry, null, 2)}\n`);
}

console.log(
  `Wrote app/${slug}/ (${written.length} files) and registered "${slug}" in components/RfpLanding/landings.json.`
);
console.log(`\nNext:`);
console.log(`  1. Words: app/${slug}/data/content.ts and the metadata in app/${slug}/layout.tsx.`);
console.log(
  `  2. Identity: the variables at the top of app/${slug}/${slug}.css, two faces in layout.tsx, ON_DARK in components/Parts.tsx.`
);
console.log(`  3. Hero figure: app/${slug}/art/hero.ts.`);
console.log(`  4. Pictures: app/${slug}/components/Pictures.tsx, one per idea, item and step.`);
console.log(`  5. Preview the live RFP with ${envVar}=<post id> or /${slug}?rfp=<post id>.`);
console.log(`\ngrep -rn "TODO\\|STARTER" app/${slug} lists what is left.`);
