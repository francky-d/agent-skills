#!/usr/bin/env node
/**
 * check-links.mjs — vérification réseau des liens des blocs `resources`.
 *
 * Usage :
 *   node scripts/check-links.mjs                 # tous les cours
 *   node scripts/check-links.mjs docker kubernetes
 *   node scripts/check-links.mjs --json          # sortie machine-readable
 *
 * Code de sortie : 1 si au moins une alerte critique (404, 410, DNS mort, timeout).
 *
 * Niveaux :
 *   critique — le lien est mort, il faut le remplacer
 *   majeur   — redirection permanente (301/308) : la doc a bougé, mettre le href à jour
 *   info     — 302/307 temporaire, 403/429 anti-bot, 5xx passager : à regarder, pas bloquant
 */

import { readdir } from 'node:fs/promises';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COURSES_DIR = join(ROOT, 'courses');

const JSON_MODE = process.argv.includes('--json');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));

const CONCURRENCY = 8;
const TIMEOUT_MS = 20000;
const MAX_HOPS = 5;
const ATTEMPTS = 3;

/**
 * Hôtes qui répondent 403/404 aux clients non-navigateur alors que la page existe.
 * Leur verdict est ramené à `info` : à vérifier à la main, jamais bloquant.
 */
const BOT_HOSTILE = [
  'youtube.com', 'youtu.be', 'amazon.com', 'amazon.fr', 'reddit.com',
  'stackoverflow.com', 'manning.com', 'oreilly.com', 'nostarch.com',
  'lulu.com', 'leanpub.com', 'packtpub.com', 'udemy.com', 'linkedin.com',
  'x.com', 'twitter.com', 'medium.com', 'feldroy.com', 'pluralsight.com',
  'freedesktop.org', 'slack.com', 'tryhackme.com', 'developer.android.com',
  'mysql.com', 'leetcode.com', 'linuxsurvival.com', 'labex.io', 'wiki.debian.org',
  'cloudflare.com', 'w3.org', 'gartner.com', 'bogleheads.org',
];

function isBotHostile(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return BOT_HOSTILE.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}
const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 course-links-check';

function severityRank(level) {
  return { info: 0, majeur: 1, critique: 2 }[level] ?? 0;
}

// ------------------------------------------------------------ collecte

/** Ne remonte que les href des blocs `type: 'resources'`, pas ceux noyés dans du code. */
function collectFromChapter(chapter) {
  const found = [];
  for (const block of chapter?.blocks ?? []) {
    if (block?.type !== 'resources') continue;
    for (const group of block.groups ?? []) {
      for (const item of group.items ?? []) {
        if (typeof item?.href === 'string') found.push({ href: item.href, label: item.label ?? '', group: group.title ?? '' });
      }
    }
  }
  return found;
}

function isExternal(href) {
  return /^https?:\/\//i.test(href);
}

async function courseSlugs() {
  const dirs = await readdir(COURSES_DIR, { withFileTypes: true });
  return dirs.filter((d) => d.isDirectory()).map((d) => d.name).sort();
}

async function collectCourse(slug) {
  const contentDir = join(COURSES_DIR, slug, 'content');
  let files;
  try {
    files = (await readdir(contentDir)).filter((f) => f.endsWith('.js')).sort();
  } catch {
    return { slug, links: [], errors: [{ file: `courses/${slug}/content`, msg: 'dossier content introuvable' }] };
  }

  const links = [];
  const errors = [];
  for (const file of files) {
    const path = join(contentDir, file);
    let chapter;
    try {
      chapter = (await import(pathToFileURL(path).href)).default;
    } catch (err) {
      errors.push({ file: relative(ROOT, path), msg: `import impossible : ${err.message}` });
      continue;
    }
    for (const link of collectFromChapter(chapter)) {
      links.push({ ...link, file: relative(ROOT, path) });
    }
  }
  return { slug, links, errors };
}

// ------------------------------------------------------------ réseau

const cache = new Map();

async function request(url, method) {
  return fetch(url, {
    method,
    redirect: 'manual',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'user-agent': USER_AGENT, accept: '*/*' },
  });
}

/**
 * Dernier recours quand la chaîne manuelle n'aboutit pas : laisser fetch suivre
 * lui-même. developer.android.com fait rebondir un client sans cookie entre ses
 * variantes de langue indéfiniment, alors que la page est servie normalement.
 */
async function followAll(url) {
  return fetch(url, {
    method: 'GET',
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'user-agent': USER_AGENT, accept: '*/*' },
  });
}

/** Suit la chaîne de redirections à la main pour distinguer permanent et temporaire. */
async function probe(url) {
  let current = url;
  let sawPermanent = false;
  const visited = new Set([url]);

  for (let hop = 0; hop < MAX_HOPS; hop += 1) {
    let res;
    try {
      res = await request(current, 'HEAD');
      // Beaucoup de sites de doc refusent HEAD — on retente en GET avant de conclure.
      // techcommunity.microsoft.com répond 400 à un HEAD et 200 au GET équivalent :
      // un 400 sur une requête aussi simple dénonce le verbe, pas l'URL.
      if ([400, 403, 405, 404, 418, 429, 501].includes(res.status)) res = await request(current, 'GET');
    } catch (err) {
      const cause = err.cause?.code ?? err.name;
      // Un timeout ne prouve pas que la page est morte : il tombe aussi quand notre
      // propre lien sature. Seul le DNS ou un refus de connexion est concluant.
      if (err.name === 'TimeoutError' || err.name === 'AbortError' || cause === 'UND_ERR_CONNECT_TIMEOUT') {
        return { level: 'majeur', status: null, msg: `non vérifiable : pas de réponse en ${TIMEOUT_MS / 1000}s`, finalUrl: current };
      }
      if (cause === 'ENOTFOUND' || cause === 'ECONNREFUSED' || cause === 'EAI_AGAIN') {
        return { level: 'critique', status: null, msg: `injoignable (${cause})`, finalUrl: current };
      }
      return { level: 'majeur', status: null, msg: `non vérifiable (${cause})`, finalUrl: current };
    }

    const { status } = res;

    if (status >= 300 && status < 400) {
      const location = res.headers.get('location');
      if (!location) return { level: 'info', status, msg: 'redirection sans en-tête Location', finalUrl: current };
      const next = new URL(location, current).href;
      if (visited.has(next)) {
        // La chaîne boucle. Si elle repasse par l'URL de départ, la page est bien
        // servie et le détour est une tentative de connexion silencieuse :
        // developer.android.com renvoie vers un OAuth `prompt=none` qui échoue,
        // puis vous ramène à la page. Une boucle qui ne revient jamais au point
        // de départ, elle, ne mène nulle part.
        return next === url
          ? { level: 'info', status, msg: 'boucle de redirection d\'authentification, page servie', finalUrl: url }
          : { level: 'majeur', status, msg: `boucle de redirection sans issue (${next})`, finalUrl: next };
      }
      visited.add(next);
      if (status === 301 || status === 308) sawPermanent = true;
      current = next;
      continue;
    }

    if (status === 404 || status === 410) {
      return { level: 'critique', status, msg: `page absente (${status})`, finalUrl: current };
    }
    // 418 « I'm a teapot » est le refus poli de plusieurs pare-feux applicatifs :
    // freedesktop.org le sert à tout client sans empreinte de navigateur.
    if (status === 403 || status === 418 || status === 429) {
      // Un refus n'est pas un feu vert : il cache l'état réel de la page. docs.ansible.com
      // a servi un challenge Cloudflare pendant une heure, masquant une redirection
      // permanente sur quarante liens qui sont passés pour vérifiés.
      return { level: 'majeur', status, msg: `non vérifiable : accès refusé (${status})`, finalUrl: current };
    }
    if (status >= 500) {
      return { level: 'info', status, msg: `erreur serveur (${status}) — possiblement passagère`, finalUrl: current };
    }
    if (status >= 400) {
      return { level: 'majeur', status, msg: `réponse inattendue (${status})`, finalUrl: current };
    }

    if (sawPermanent && current !== url) {
      return { level: 'majeur', status, msg: `redirection permanente vers ${current}`, finalUrl: current };
    }
    if (current !== url) {
      // Une redirection temporaire qui change de domaine n'est pas une redirection de
      // langue : GitLab renvoie ses pages supprimées vers une page d'authentification
      // au lieu d'un 404, et le lien passerait pour vivant.
      const sameHost = new URL(current).hostname === new URL(url).hostname;
      return sameHost
        ? { level: 'info', status, msg: `redirection temporaire vers ${current}`, finalUrl: current }
        : { level: 'majeur', status, msg: `redirigé vers un autre domaine : ${current}`, finalUrl: current };
    }
    return { level: null, status, msg: 'ok', finalUrl: current };
  }

  // La boucle manuelle a rendu les armes. Avant de crier au lien mort, on laisse
  // fetch suivre la chaîne : si la page finit par être servie, le lien est bon.
  try {
    const res = await followAll(url);
    if (res.status >= 200 && res.status < 300) {
      const sameHost = new URL(res.url).hostname === new URL(url).hostname;
      return sameHost
        ? { level: 'info', status: res.status, msg: `chaîne de redirections, page servie (${res.url})`, finalUrl: res.url }
        : { level: 'majeur', status: res.status, msg: `redirigé vers un autre domaine : ${res.url}`, finalUrl: res.url };
    }
  } catch {
    // On retombe sur le verdict de la boucle manuelle.
  }
  return { level: 'majeur', status: null, msg: `plus de ${MAX_HOPS} redirections`, finalUrl: current };
}

/**
 * Un `critique` isolé est souvent un hoquet réseau : le lot entier d'un cours tombe
 * en timeout parce que la connexion sature, pas parce que la doc a disparu. On ne
 * conclut à la mort d'un lien qu'après plusieurs tentatives espacées.
 */
async function probeWithRetry(url) {
  let verdict;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    verdict = await probe(url);
    if (verdict.level !== 'critique' && !String(verdict.msg).startsWith('non vérifiable')) break;
    if (attempt < ATTEMPTS) await new Promise((r) => setTimeout(r, 1500 * attempt));
  }
  const unproven = verdict.level === 'critique' || String(verdict.msg).startsWith('non vérifiable');
  if (unproven && isBotHostile(url)) {
    return { ...verdict, level: 'info', msg: `${verdict.msg} — hôte connu pour bloquer les robots, à vérifier à la main` };
  }
  return verdict;
}

function checkUrl(url) {
  if (cache.has(url)) return cache.get(url);
  const promise = probeWithRetry(url);
  cache.set(url, promise);
  return promise;
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await fn(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

// ------------------------------------------------------------ exécution

const targets = args.length > 0 ? args : await courseSlugs();
const collected = [];
for (const slug of targets) collected.push(await collectCourse(slug));

// Dédoublonnage : le même lien revient dans le .en et le .fr, une seule requête suffit.
const urls = [...new Set(collected.flatMap((c) => c.links.map((l) => l.href)).filter(isExternal))];
const verdicts = new Map();
await mapLimit(urls, CONCURRENCY, async (url) => {
  verdicts.set(url, await checkUrl(url));
});

const reports = collected.map(({ slug, links, errors }) => {
  const findings = [...errors.map((e) => ({ level: 'critique', ...e }))];
  const seen = new Set();

  for (const link of links) {
    if (!isExternal(link.href)) continue;
    const verdict = verdicts.get(link.href);
    if (!verdict?.level) continue;
    const key = `${link.href}|${link.file}`;
    if (seen.has(key)) continue;
    seen.add(key);
    findings.push({
      level: verdict.level,
      file: link.file,
      href: link.href,
      label: link.label,
      status: verdict.status,
      msg: verdict.msg,
    });
  }

  const external = links.filter((l) => isExternal(l.href)).length;
  return { slug, checked: external, internal: links.length - external, findings };
});

if (JSON_MODE) {
  console.log(JSON.stringify({ courses: reports, uniqueUrls: urls.length }, null, 2));
} else {
  let total = 0;
  let critical = 0;
  for (const report of reports) {
    if (report.findings.length === 0) {
      console.log(`✅ ${report.slug} — ${report.checked} lien(s) externe(s)`);
      continue;
    }
    total += report.findings.length;
    critical += report.findings.filter((f) => f.level === 'critique').length;
    const worst = report.findings.reduce((max, f) => (severityRank(f.level) > severityRank(max) ? f.level : max), 'info');
    console.log(`\n${worst === 'critique' ? '❌' : '⚠️ '} ${report.slug} — ${report.findings.length} alerte(s) sur ${report.checked} lien(s)`);
    for (const f of report.findings) {
      console.log(`   [${f.level}] ${f.file}`);
      console.log(`      ${f.href ?? ''}`);
      console.log(`      ${f.msg}`);
    }
  }
  console.log(`\n— ${targets.length} cours, ${urls.length} URL uniques : ${total} alerte(s), ${critical} critique(s)`);
}

process.exit(reports.some((r) => r.findings.some((f) => f.level === 'critique')) ? 1 : 0);
