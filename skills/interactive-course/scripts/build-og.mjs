#!/usr/bin/env node
/**
 * build-og.mjs — aperçus de partage des pages de cours.
 *
 * Usage :
 *   node scripts/build-og.mjs                  # tous les cours du catalogue
 *   node scripts/build-og.mjs symfony-for-laravel-devs rust
 *   node scripts/build-og.mjs --meta-only      # balises seulement, sans image
 *
 * Pour chaque cours de site/courses.js :
 *   1. photographie scripts/og/card.html dans Chrome headless et l'enregistre
 *      en courses/<slug>/og.jpg (1200×630) ;
 *   2. écrit le <title> et le bloc Open Graph dans courses/<slug>/index.html.
 *
 * À relancer pour un cours dès que son titre, sa description, son niveau, ses
 * heures, ses chapitres, ses couleurs ou son icône changent :
 * validate-courses.mjs refuse un aperçu qui ne suit plus le catalogue.
 *
 * Prérequis : Google Chrome ou Chromium (CHROME_PATH pour un autre chemin),
 * et `sips` (macOS) ou ImageMagick (`magick`) pour la conversion en JPEG.
 */

import { readFile, writeFile, mkdtemp, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { loadCatalogue, ogFields, injectOg, OG_IMAGE, OG_WIDTH, OG_HEIGHT } from './lib/og.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const META_ONLY = process.argv.includes('--meta-only');
const MAX_BYTES = 300 * 1024; // au-delà, WhatsApp peut renoncer à l'image

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser',
  ].filter(Boolean);
  return candidates.find((c) => (c.includes('/') ? existsSync(c) : spawnSync('which', [c]).status === 0));
}

function findConverter() {
  if (spawnSync('which', ['sips']).status === 0) {
    return (png, jpg) => spawnSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', jpg], { encoding: 'utf8' });
  }
  if (spawnSync('which', ['magick']).status === 0) {
    return (png, jpg) => spawnSync('magick', [png, '-quality', '82', jpg], { encoding: 'utf8' });
  }
  return null;
}

function run(command, argv, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(command, argv, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    const timer = setTimeout(() => { stderr += '\ndélai dépassé'; child.kill('SIGKILL'); }, timeoutMs);
    child.on('close', () => { clearTimeout(timer); resolve(stderr); });
    child.on('error', (e) => { clearTimeout(timer); resolve(`${stderr}\n${e.message}`); });
  });
}

function encodeCard(card) {
  return Buffer.from(JSON.stringify(card), 'utf8').toString('base64url');
}

const TEMPLATE = pathToFileURL(join(ROOT, 'scripts/og/card.html')).href;

async function renderImage({ chrome, convert, tmp, slug, card }) {
  const png = join(tmp, `${slug}.png`);
  // Pas de --user-data-dir : avec un profil neuf, Chrome prend la capture mais
  // ne rend pas la main (90 s mesurées contre 3 s avec le profil par défaut).
  const stderr = await run(chrome, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--force-device-scale-factor=1', `--window-size=${OG_WIDTH},${OG_HEIGHT}`,
    '--virtual-time-budget=10000', `--screenshot=${png}`, `${TEMPLATE}#${encodeCard(card)}`,
  ], 60_000);
  if (!existsSync(png)) throw new Error(`capture Chrome échouée : ${stderr.trim().split('\n').pop()}`);

  const jpg = join(ROOT, 'courses', slug, OG_IMAGE);
  const conv = convert(png, jpg);
  if (conv.status !== 0) throw new Error(`conversion JPEG échouée : ${(conv.stderr || '').trim()}`);
  return (await stat(jpg)).size;
}

const courses = await loadCatalogue();
const known = new Set(courses.map((c) => c.slug));
for (const slug of args) {
  if (!known.has(slug)) {
    console.error(`Cours absent du catalogue : ${slug}`);
    process.exit(2);
  }
}
const targets = courses.filter((c) => args.length === 0 || args.includes(c.slug));

let chrome; let convert; let tmp;
if (!META_ONLY) {
  chrome = findChrome();
  convert = findConverter();
  if (!chrome) { console.error('Chrome introuvable (définis CHROME_PATH).'); process.exit(2); }
  if (!convert) { console.error('Ni sips ni magick : impossible de produire le JPEG.'); process.exit(2); }
  tmp = await mkdtemp(join(tmpdir(), 'og-'));
}

let failures = 0;
try {
  for (const course of targets) {
    const indexPath = join(ROOT, 'courses', course.slug, 'index.html');
    try {
      const fields = await ogFields(course);
      let note = '';
      if (!META_ONLY) {
        const size = await renderImage({ chrome, convert, tmp, slug: course.slug, card: fields.card });
        note = ` — ${OG_IMAGE} ${Math.round(size / 1024)} Ko${size > MAX_BYTES ? ' (TROP LOURD)' : ''}`;
        if (size > MAX_BYTES) failures += 1;
      }
      // Relu juste avant l'écriture : une autre session peut éditer la page.
      const html = await readFile(indexPath, 'utf8');
      const next = injectOg(html, fields);
      if (next !== html) await writeFile(indexPath, next);
      console.log(`✓ ${course.slug} [${fields.lang}]${note}`);
    } catch (e) {
      failures += 1;
      console.error(`✗ ${course.slug} : ${e.message}`);
    }
  }
} finally {
  if (tmp) await rm(tmp, { recursive: true, force: true });
}

console.log(`\n${targets.length - failures}/${targets.length} aperçu(s) à jour`);
process.exit(failures ? 1 : 0);
