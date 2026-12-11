#!/usr/bin/env node
/**
 * check-freshness.mjs — vérification réseau des versions enseignées.
 *
 * Usage :
 *   node scripts/check-freshness.mjs                 # tous les manifestes versions.json
 *   node scripts/check-freshness.mjs vue-typescript  # cours ciblés
 *   node scripts/check-freshness.mjs --json          # sortie machine-readable
 *
 * Code de sortie : 1 si au moins une alerte critique (EOL, archive GitHub, package abandonné).
 */

import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COURSES_DIR = join(ROOT, 'courses');
const TODAY = new Date().toISOString().slice(0, 10);

const JSON_MODE = process.argv.includes('--json');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));

const cache = new Map();

function severityRank(level) {
  return { info: 0, majeur: 1, critique: 2 }[level] ?? 0;
}

function compareVersions(a, b) {
  const pa = parseVersionParts(a);
  const pb = parseVersionParts(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da !== db) return da > db ? 1 : -1;
  }
  return 0;
}

function parseVersionParts(value) {
  const match = String(value).match(/\d+(?:\.\d+){0,2}/);
  if (!match) return [];
  return match[0].split('.').map((p) => Number.parseInt(p, 10));
}

function parseTaughtVersion(value) {
  const parts = parseVersionParts(value);
  if (parts.length === 0) return null;
  return { raw: String(value), parts, major: parts[0], minor: parts[1] };
}

function normalizeLatest(value) {
  return String(value).replace(/^v/, '').replace(/[+-].*$/, '');
}

async function fetchJson(url, headers = {}) {
  if (cache.has(url)) return cache.get(url);
  const promise = fetch(url, {
    headers: {
      'user-agent': 'course-freshness-check',
      accept: 'application/json',
      ...headers,
    },
  }).then(async (res) => {
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return res.json();
  });
  cache.set(url, promise);
  return promise;
}

async function fetchNpm(name) {
  const data = await fetchJson(`https://registry.npmjs.org/${encodeURIComponent(name).replace('%40', '@')}`);
  return { latest: normalizeLatest(data['dist-tags']?.latest), deprecated: data.versions?.[data['dist-tags']?.latest]?.deprecated };
}

async function fetchPyPi(name) {
  const data = await fetchJson(`https://pypi.org/pypi/${encodeURIComponent(name)}/json`);
  return { latest: normalizeLatest(data.info?.version) };
}

async function fetchPackagist(name) {
  const data = await fetchJson(`https://repo.packagist.org/p2/${name}.json`);
  const versions = data.packages?.[name] ?? [];
  const stable = versions.find((v) => !/[.-](?:dev|alpha|beta|RC)\d*$/i.test(v.version_normalized ?? v.version));
  return {
    latest: normalizeLatest(stable?.version ?? versions[0]?.version),
    abandoned: stable?.abandoned ?? versions[0]?.abandoned,
  };
}

async function fetchGoModule(name) {
  const data = await fetchJson(`https://proxy.golang.org/${encodeURIComponent(name).replaceAll('%2F', '/')}/@latest`);
  return { latest: normalizeLatest(data.Version) };
}

async function fetchGithub(repo) {
  const [owner, name] = repo.split('/');
  const [repoData, releaseData] = await Promise.all([
    fetchJson(`https://api.github.com/repos/${owner}/${name}`),
    fetchJson(`https://api.github.com/repos/${owner}/${name}/releases/latest`).catch(() => null),
  ]);
  return {
    latest: normalizeLatest(releaseData?.tag_name ?? repoData.default_branch ?? ''),
    archived: Boolean(repoData.archived),
  };
}

async function fetchCrates(name) {
  const data = await fetchJson(`https://crates.io/api/v1/crates/${encodeURIComponent(name)}`);
  return { latest: normalizeLatest(data.crate?.max_stable_version ?? '') };
}

async function fetchEol(product) {
  return fetchJson(`https://endoflife.date/api/${product}.json`);
}

function compareRegistryVersion(taught, latest) {
  const tv = parseTaughtVersion(taught);
  const lv = parseTaughtVersion(latest);
  if (!tv || !lv) return null;
  if (lv.major > tv.major) {
    return { level: 'majeur', msg: `version enseignée ${taught} en retard d'une majeure (latest ${latest})` };
  }
  if (lv.major === tv.major && tv.minor !== undefined && lv.minor !== undefined && lv.minor > tv.minor) {
    return { level: 'info', msg: `version enseignée ${taught} en retard d'une mineure (latest ${latest})` };
  }
  return null;
}

function dateIsPast(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && value < TODAY;
}

function findEolCycle(rows, taught) {
  const raw = String(taught);
  const versions = [...raw.matchAll(/\d+(?:\.\d+)?/g)].map((m) => m[0]);
  for (const v of versions) {
    const exact = rows.find((row) => String(row.cycle) === v);
    if (exact) return exact;
  }
  const first = versions[0];
  if (!first) return null;
  return rows.find((row) => String(row.cycle).startsWith(`${first}.`) || String(row.cycle) === first);
}

async function checkEntry(key, spec) {
  const [source, name] = key.split(/:(.+)/);
  const taught = spec?.taught;
  const findings = [];
  if (!taught) {
    findings.push({ level: 'info', key, taught, latest: null, msg: '`taught` absent du manifeste' });
    return findings;
  }

  try {
    let latest = null;
    let extra = {};
    if (source === 'npm') ({ latest, ...extra } = await fetchNpm(name));
    else if (source === 'pypi') ({ latest, ...extra } = await fetchPyPi(name));
    else if (source === 'packagist') ({ latest, ...extra } = await fetchPackagist(name));
    else if (source === 'go') ({ latest, ...extra } = await fetchGoModule(name));
    else if (source === 'github') ({ latest, ...extra } = await fetchGithub(name));
    else if (source === 'crates') ({ latest, ...extra } = await fetchCrates(name));
    else if (source === 'endoflife') {
      const rows = await fetchEol(name);
      const cycle = findEolCycle(rows, taught);
      if (!cycle) {
        findings.push({ level: 'info', key, taught, latest: null, msg: `cycle EOL introuvable pour ${taught}` });
        return findings;
      }
      latest = rows[0]?.latest ?? rows[0]?.cycle;
      const eol = cycle.eol;
      if (eol === true || dateIsPast(eol)) {
        findings.push({ level: 'critique', key, taught, latest, msg: `cycle ${cycle.cycle} EOL${typeof eol === 'string' ? ` depuis ${eol}` : ''}` });
      } else {
        const support = cycle.support;
        if (dateIsPast(support)) findings.push({ level: 'majeur', key, taught, latest, msg: `cycle ${cycle.cycle} hors support actif depuis ${support}, EOL ${eol}` });
      }
      return findings;
    } else {
      findings.push({ level: 'info', key, taught, latest: null, msg: `source inconnue "${source}"` });
      return findings;
    }

    if (extra.archived) findings.push({ level: 'critique', key, taught, latest, msg: 'dépôt GitHub archivé' });
    if (extra.abandoned) findings.push({ level: 'critique', key, taught, latest, msg: `package Packagist abandonné${typeof extra.abandoned === 'string' ? `, remplaçant conseillé : ${extra.abandoned}` : ''}` });
    if (extra.deprecated) findings.push({ level: 'critique', key, taught, latest, msg: `package npm déprécié : ${extra.deprecated}` });

    if (latest && compareVersions(taught, latest) !== 0) {
      const comparison = compareRegistryVersion(taught, latest);
      if (comparison) findings.push({ key, taught, latest, ...comparison });
    }
  } catch (err) {
    findings.push({ level: 'info', key, taught, latest: null, msg: `vérification impossible : ${err.message}` });
  }

  return findings;
}

async function readManifest(slug) {
  const path = join(COURSES_DIR, slug, 'versions.json');
  if (!existsSync(path)) return null;
  return JSON.parse(await readFile(path, 'utf8'));
}

async function courseSlugsWithManifest() {
  const dirs = (await readdir(COURSES_DIR, { withFileTypes: true }))
    .filter((d) => d.isDirectory() && d.name !== '_template')
    .map((d) => d.name)
    .sort();
  return dirs.filter((slug) => existsSync(join(COURSES_DIR, slug, 'versions.json')));
}

const targets = args.length > 0 ? args : await courseSlugsWithManifest();
const reports = [];

for (const slug of targets) {
  const manifest = await readManifest(slug);
  if (!manifest) {
    reports.push({ slug, verifiedAt: null, findings: [{ level: 'info', key: slug, taught: null, latest: null, msg: 'versions.json absent' }] });
    continue;
  }
  const entries = Object.entries(manifest.libs ?? {});
  const findings = (await Promise.all(entries.map(([key, spec]) => checkEntry(key, spec)))).flat();
  reports.push({ slug, verifiedAt: manifest.verifiedAt, findings });
}

if (JSON_MODE) {
  console.log(JSON.stringify({ checkedAt: TODAY, reports }, null, 2));
} else {
  let total = 0;
  let critical = 0;
  for (const report of reports) {
    const visible = report.findings.filter((f) => severityRank(f.level) > 0 || f.level === 'info');
    if (visible.length === 0) {
      console.log(`✅ ${report.slug}`);
      continue;
    }
    total += visible.length;
    critical += visible.filter((f) => f.level === 'critique').length;
    const worst = visible.reduce((max, f) => (severityRank(f.level) > severityRank(max) ? f.level : max), 'info');
    console.log(`\n${worst === 'critique' ? '❌' : '⚠️ '} ${report.slug} — ${visible.length} alerte(s)`);
    for (const f of visible) {
      const latest = f.latest ? ` ; latest ${f.latest}` : '';
      console.log(`   [${f.level}] ${f.key} — ${f.msg} (enseigné ${f.taught ?? 'n/a'}${latest})`);
    }
  }
  console.log(`\n— ${targets.length} manifeste(s) vérifié(s) : ${total} alerte(s), ${critical} critique(s)`);
}

const hasCritical = reports.some((r) => r.findings.some((f) => f.level === 'critique'));
process.exit(hasCritical ? 1 : 0);
