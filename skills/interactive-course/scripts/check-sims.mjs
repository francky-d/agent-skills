#!/usr/bin/env node
/**
 * Vérifie dans un vrai navigateur les blocs `{ type: 'sim' }` (shared/js/sims/core.js).
 *
 *   node scripts/check-sims.mjs            # tous les cours qui contiennent une simulation
 *   node scripts/check-sims.mjs go-senior  # un ou plusieurs slugs
 *
 * Le validateur tourne dans Node : il voit la forme du bloc, pas ce qui se passe
 * au montage. Une simulation qui lève une exception est remplacée à l'écran par
 * « Simulation … indisponible » : la page ne casse pas, donc personne ne le voit.
 * Ce script ouvre chaque cours dans Chromium et, pour chaque simulation :
 *   - vérifie qu'elle a bien dessiné un SVG ;
 *   - la déroule pas à pas jusqu'à la fin (500 pas au plus) ;
 *   - active chaque élément cliquable au clavier (Entrée) ;
 *   - relève toute erreur JavaScript ou console.
 *
 * Prérequis : Playwright et un Chromium (`npm i -g playwright` ou l'image CI).
 * Sans navigateur, le contrôle annonce SKIPPED (--require-browser rend l'absence bloquante).
 * Lance-le avant de livrer un cours qui ajoute
 * ou modifie une simulation.
 */
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname, extname, normalize, sep, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

async function loadPlaywright() {
  try { return await import('playwright'); } catch {}
  try { return createRequire(import.meta.url)('playwright'); } catch {}
  for (const dir of [process.env.NODE_PATH, '/usr/local/lib/node_modules', '/usr/lib/node_modules'].filter(Boolean)) {
    try { return createRequire(join(dir, 'noop.js'))('playwright'); } catch {}
  }
  skipBrowser('Playwright introuvable : installe Playwright et Chromium pour exécuter ce contrôle.');
}

async function filesOf(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of await readdir(dir)) {
    const p = join(dir, name);
    if ((await stat(p)).isDirectory()) out.push(...await filesOf(p));
    else if (name.endsWith('.js')) out.push(p);
  }
  return out;
}

const SIM_BLOCK = /type['"]?\s*:\s*['"]sim['"]/g;

/**
 * Nombre de blocs sim attendus par langue, lu dans les sources : la page doit
 * en afficher autant. Sans ce compte, un import cassé qui empêche tout le
 * cours de démarrer donnerait « 0 simulation, 0 problème ».
 * Un chapitre sans version dans une langue retombe sur l'autre (course-loader).
 */
async function expectedSims(slug) {
  const files = await filesOf(join(ROOT, 'courses', slug, 'content'));
  const byBase = {};
  for (const f of files) {
    const m = basename(f).match(/^(.+?)(?:\.(en|fr))?\.js$/);
    const count = ((await readFile(f, 'utf8')).match(SIM_BLOCK) || []).length;
    (byBase[m[1]] ??= {})[m[2] || '*'] = count;
  }
  const bilingual = Object.values(byBase).some((v) => 'en' in v || 'fr' in v);
  const langs = bilingual ? ['fr', 'en'] : ['fr'];
  const out = {};
  for (const lang of langs) {
    const other = lang === 'fr' ? 'en' : 'fr';
    out[lang] = Object.values(byBase).reduce((n, v) => n + (v['*'] ?? v[lang] ?? v[other] ?? 0), 0);
  }
  return out;
}

async function coursesWithSims(only) {
  const slugs = only.length ? only : (await readdir(join(ROOT, 'courses'))).filter((s) => !s.startsWith('_'));
  const found = [];
  for (const slug of slugs) {
    const expected = await expectedSims(slug);
    if (Object.values(expected).some((n) => n > 0)) found.push({ slug, expected });
    else if (only.length) console.warn(`⚠️  ${slug} : aucun bloc sim trouvé`);
  }
  return found;
}

function serve() {
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(ROOT, path));
    if (file !== ROOT && !file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function checkCourse(browser, base, slug, lang) {
  const page = await browser.newPage({ locale: lang === 'fr' ? 'fr-FR' : 'en-US' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`exception : ${e.message}`));
  page.on('console', (m) => {
    // Les 404 sur content/*.en.js|*.fr.js sont le repli normal du chargeur bilingue.
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`console : ${m.text()}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && !/\/content\/[^/]+\.(en|fr)\.js$/.test(r.url())) errors.push(`HTTP ${r.status()} : ${r.url()}`);
  });
  await page.goto(`${base}/courses/${slug}/?lang=${lang}`, { waitUntil: 'networkidle' });

  const result = await page.evaluate(async () => {
    const figs = [...document.querySelectorAll('figure.sim')];
    const sims = window.__sims || {};
    const rows = [];
    for (const fig of figs) {
      const name = fig.dataset.sim || '?';
      const row = { name, problems: [] };
      const svg = fig.querySelector('svg');
      if (!svg || svg.childElementCount === 0) row.problems.push('aucun SVG dessiné (exception au montage ?)');
      if (fig.dataset.simError) row.problems.push(fig.textContent.trim().slice(0, 120));
      if (svg && !svg.querySelector('desc')?.textContent.trim()) row.problems.push('`desc` vide : rien à lire pour un lecteur d\'écran');
      if (svg && !fig.querySelector('.sim-legend')?.textContent.trim()) row.problems.push('`legend` absente : la couleur ne doit jamais porter le sens seule');
      const api = sims[name];
      if (!api) {
        row.problems.push('absente du registre (defineSim/createSim non appelé ou nom différent)');
        rows.push(row);
        continue;
      }
      if (api.host !== fig) row.problems.push('nom en double : une autre simulation porte le même `name`');
      try {
        api.reset();
        let n = 0;
        while (n < 500 && api.step() !== false) n++;
        row.steps = n;
        if (n >= 500) row.problems.push('ne se termine pas en 500 pas (step() ne renvoie jamais false)');
        api.reset();
      } catch (e) {
        row.problems.push(`erreur en déroulant : ${e.message}`);
      }
      const count = fig.querySelectorAll('.clickable').length;
      for (let i = 0; i < count; i++) {
        const el = fig.querySelectorAll('.clickable')[i];
        if (!el) { row.problems.push(`élément cliquable ${i} disparu après un redessin`); break; }
        try {
          el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        } catch (e) {
          row.problems.push(`clic clavier ${i} : ${e.message}`);
        }
      }
      row.clickables = count;
      const cap = fig.querySelector('.sim-caption');
      if (!cap || !cap.textContent.trim()) row.problems.push('légende (`caption`) vide');
      rows.push(row);
    }
    return rows;
  });
  await page.close();
  return { slug, rows: result, errors };
}

const only = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const slugs = await coursesWithSims(only);
if (!slugs.length) { console.log('Aucun cours avec un bloc sim.'); process.exit(0); }

const { chromium } = await loadPlaywright();
let browser;
try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
} catch (error) {
  if (/executable.*(?:doesn.t exist|not found)|browser.*not installed/i.test(error.message)) skipBrowser('Chromium absent : installe le navigateur Playwright pour exécuter ce contrôle.');
  throw error;
}
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
let failed = 0;
try {
  for (const { slug, expected } of slugs) {
    for (const [lang, want] of Object.entries(expected)) {
      const { rows, errors } = await checkCourse(browser, base, slug, lang);
      const bad = rows.filter((r) => r.problems.length);
      if (rows.length !== want) errors.unshift(`${rows.length} simulation(s) affichée(s) pour ${want} bloc(s) sim dans les sources (import cassé ? cours qui ne démarre pas ?)`);
      failed += bad.length + errors.length;
      console.log(`${bad.length || errors.length ? '❌' : '✅'} ${slug} [${lang}] — ${rows.length}/${want} simulation(s)`);
      for (const r of rows) {
        const info = r.steps != null ? `${r.steps} pas` : '';
        const clk = r.clickables ? `, ${r.clickables} cliquable(s)` : '';
        console.log(`   ${r.problems.length ? '✗' : '·'} ${r.name} ${info}${clk}`);
        for (const p of r.problems) console.log(`       ${p}`);
      }
      for (const e of errors) console.log(`   ✗ ${e}`);
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`\n— ${slugs.length} cours, ${failed} problème(s)`);
process.exit(failed ? 1 : 0);

function skipBrowser(reason) {
  console.log(`SKIPPED — contrôle navigateur non exécuté. ${reason}`);
  process.exit(process.argv.includes('--require-browser') ? 2 : 0);
}
