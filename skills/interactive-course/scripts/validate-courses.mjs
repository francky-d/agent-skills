#!/usr/bin/env node
/**
 * validate-courses.mjs — validation du contenu des cours.
 *
 * Usage :
 *   node scripts/validate-courses.mjs              # tous les cours
 *   node scripts/validate-courses.mjs nextjs aws   # cours ciblés
 *   node scripts/validate-courses.mjs --quiet      # n'affiche que les cours en erreur/warning
 *   node scripts/validate-courses.mjs --snippets   # parse aussi les snippets de code
 *
 * Vérifie, sans dépendance externe :
 *   1. Schéma des chapitres (id, title, blocks[], types de blocks connus du registre partagé)
 *   2. Quiz (index `correct` valide, options non dupliquées, explanation présente)
 *   3. Parité fr/en (appariement des fichiers, ids identiques, comptes de blocks/questions,
 *      même index `correct` dans les deux langues)
 *   4. Config ↔ fichiers (chapitres de course.config.js vs contenu de content/)
 *   5. index.html ↔ dossiers de cours (+ data-chapters vs course.config.js)
 *   6. Liens internes (#chapter-id) et inter-cours (../slug/)
 *   7. Cohérence de versions (mélanges de versions majeures dans un même cours)
 *   8. Traductions suspectes (copie EN dans .fr.js, anglais résiduel)
 *   9. Parcours d'apprentissage (site/paths.js : slugs existants et catalogués,
 *      ids uniques, titres/descriptions bilingues)
 *  10. Projet fil rouge, pour les cours qui déclarent `project:` dans course.config.js
 *      (vocabulaire des jalons, ordre non décroissant, couverture from→to, un `wall`
 *      suivi d'un `project-step`, endpoints présents au contrat, parité fr/en)
 *  11. Aperçu de partage : bloc Open Graph de index.html et og.jpg à jour du
 *      catalogue (scripts/build-og.mjs les produit)
 *
 * Code de sortie : 1 si au moins une erreur (les warnings n'affectent pas le code de sortie).
 */

import { readdir, readFile } from 'node:fs/promises';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import SITE from '../site/config.js';
import { spawnSync } from 'node:child_process';
import { extractSnippets } from './lib/extract-snippets.mjs';
import { loadCatalogue, ogFields, ogBlock, OG_START, OG_IMAGE } from './lib/og.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COURSES_DIR = join(ROOT, 'courses');

// ---------------------------------------------------------------- helpers

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const QUIET = process.argv.includes('--quiet');
const CHECK_SNIPPETS = process.argv.includes('--snippets');

function stripSuffix(file) {
  // '03-foo.en.js' -> { base: '03-foo', lang: 'en' } ; '03-foo.js' -> { base: '03-foo', lang: null }
  const m = file.match(/^(.+?)\.(en|fr)\.js$/);
  if (m) return { base: m[1], lang: m[2] };
  return { base: file.replace(/\.js$/, ''), lang: null };
}

async function loadRegistryTypes() {
  const src = await readFile(join(ROOT, 'shared/js/renderers/index.js'), 'utf8');
  const body = src.match(/const registry = \{([\s\S]*?)\};/);
  if (!body) throw new Error('Registre des renderers introuvable dans shared/js/renderers/index.js');
  const types = new Set();
  // entrées du registre : raccourci (`explanation,`) ou alias (`diagram: svg,` / `'code-block': codeBlock,`)
  for (const m of body[1].matchAll(/^\s*(?:'([^']+)'|([a-zA-Z][\w-]*))\s*[:,]/gm)) {
    types.add(m[1] ?? m[2]);
  }
  return types;
}

// ------------------------------------------------------- version scanning

const VERSION_PATTERNS = [
  { tech: 'Next.js', re: /Next\.?js\s+(\d{2})\b/gi, major: (v) => v, min: 9, max: 30 },
  { tech: 'Laravel', re: /Laravel\s+(\d{1,2})\b/g, major: (v) => v, min: 8, max: 20 },
  { tech: 'Expo SDK', re: /SDK\s+(\d{2})\b/g, major: (v) => v, min: 40, max: 70 },
  { tech: 'Kubernetes', re: /(?:Kubernetes|K8s)\s+v?(1\.\d+)\b/gi, major: (v) => v },
  { tech: 'Terraform', re: /Terraform\s+v?(\d+\.\d+)\b/gi, major: (v) => v },
  { tech: 'PHP', re: /PHP\s+([78]\.\d+)\b/g, major: (v) => v },
  { tech: 'Python', re: /Python\s+(3\.\d+)\b/g, major: (v) => v },
  { tech: 'Node.js', re: /Node(?:\.js)?\s+v?(\d{2})\b/g, major: (v) => v, min: 14, max: 30 },
  { tech: 'TypeScript', re: /TypeScript\s+(\d\.\d)\b/g, major: (v) => v },
  { tech: 'React', re: /React\s+(\d{2})\b/g, major: (v) => v, min: 16, max: 25 },
  { tech: 'Vue', re: /Vue\s+(\d)(?:\.\d+)?\b/g, major: (v) => v, min: 2, max: 4 },
  { tech: 'Django', re: /Django\s+(\d)(?:\.\d+)?\b/g, major: (v) => v, min: 3, max: 7 },
  { tech: 'Symfony', re: /Symfony\s+(\d)(?:\.\d+)?\b/g, major: (v) => v, min: 5, max: 9 },
  { tech: 'Go', re: /Go\s+(1\.\d+)\b/g, major: (v) => v },
];

function scanVersions(sources /* Map<file, text> */) {
  const findings = new Map(); // tech -> Map<version, Set<file>>
  for (const [file, text] of sources) {
    for (const p of VERSION_PATTERNS) {
      for (const m of text.matchAll(p.re)) {
        const num = parseFloat(m[1]);
        if (p.min !== undefined && (num < p.min || num > p.max)) continue;
        const v = p.major(m[1]);
        if (!findings.has(p.tech)) findings.set(p.tech, new Map());
        const byVersion = findings.get(p.tech);
        if (!byVersion.has(v)) byVersion.set(v, new Set());
        byVersion.get(v).add(file);
      }
    }
  }
  return findings;
}

// ----------------------------------------------------- translation scan

const TEXT_SKIP_KEYS = new Set([
  'code',
  'svg',
  'filename',
  'lang',
  'language',
  'href',
  'url',
  'icon',
]);

const TEXT_SKIP_BLOCK_TYPES = new Set(['code']);

const ENGLISH_STOPWORDS = [
  'about',
  'after',
  'again',
  'also',
  'because',
  'before',
  'between',
  'can',
  'does',
  'each',
  'from',
  'have',
  'how',
  'instead',
  'into',
  'must',
  'should',
  'than',
  'that',
  'their',
  'them',
  'then',
  'these',
  'this',
  'those',
  'under',
  'what',
  'when',
  'where',
  'why',
  'will',
  'with',
  'without',
  'you',
  'your',
];

function decodeBasicEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripMarkupAndCode(text) {
  return decodeBasicEntities(String(text))
    .replace(/<pre\b[\s\S]*?<\/pre>/gi, ' ')
    .replace(/<code\b[\s\S]*?<\/code>/gi, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
}

function normalizeNaturalLine(text) {
  const stripped = stripMarkupAndCode(text)
    .replace(/[`*_~#|()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('fr-FR');

  if (!stripped) return null;
  const letters = stripped.match(/\p{L}/gu)?.length ?? 0;
  const words = stripped.match(/\p{L}[\p{L}'-]*/gu) ?? [];
  if (letters < 18 || words.length < 4) return null;
  return stripped;
}

function collectNaturalLines(value, lines = [], key = null) {
  if (value == null) return lines;
  if (typeof value === 'string') {
    if (!TEXT_SKIP_KEYS.has(key)) {
      const normalized = normalizeNaturalLine(value);
      if (normalized) lines.push(normalized);
    }
    return lines;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectNaturalLines(item, lines, key));
    return lines;
  }
  if (typeof value === 'object') {
    if (TEXT_SKIP_BLOCK_TYPES.has(value.type)) return lines;
    for (const [childKey, childValue] of Object.entries(value)) {
      if (TEXT_SKIP_KEYS.has(childKey)) continue;
      collectNaturalLines(childValue, lines, childKey);
    }
  }
  return lines;
}

function englishStopwordHits(line) {
  const hits = new Set();
  for (const word of ENGLISH_STOPWORDS) {
    if (new RegExp(`\\b${word}\\b`, 'i').test(line)) hits.add(word);
  }
  return hits.size;
}

function translationSuspicion(enChapter, frChapter) {
  const enLines = collectNaturalLines(enChapter);
  const frLines = collectNaturalLines(frChapter);
  const comparable = Math.min(enLines.length, frLines.length);
  if (comparable < 8) return null;

  const enSet = new Set(enLines);
  const frSet = new Set(frLines);
  const identical = [...frSet].filter((line) => enSet.has(line)).length;
  const identicalRatio = identical / Math.min(enSet.size, frSet.size);

  const englishLooking = frLines.filter((line) => englishStopwordHits(line) >= 3).length;
  const englishRatio = englishLooking / frLines.length;

  if (identicalRatio >= 0.7 && identical >= 8) {
    return `traduction suspecte : ${Math.round(identicalRatio * 100)} % des lignes longues sont identiques à l'anglais (${identical}/${Math.min(enSet.size, frSet.size)})`;
  }
  if (englishRatio >= 0.25 && englishLooking >= 5) {
    return `anglais résiduel suspect dans .fr.js : ${Math.round(englishRatio * 100)} % des lignes textuelles contiennent plusieurs stopwords anglais (${englishLooking}/${frLines.length})`;
  }
  return null;
}

// ---------------------------------------------------------- snippet scan

let typeScriptModule;
let typeScriptLoaded = false;
let yamlModule;
let yamlLoaded = false;

async function getTypeScript() {
  if (!typeScriptLoaded) {
    typeScriptLoaded = true;
    try {
      typeScriptModule = await import('typescript');
    } catch {
      typeScriptModule = null;
    }
  }
  return typeScriptModule;
}

async function getYaml() {
  if (!yamlLoaded) {
    yamlLoaded = true;
    try {
      yamlModule = await import('yaml');
    } catch {
      yamlModule = null;
    }
  }
  return yamlModule;
}

function commandExists(command) {
  const result = spawnSync('command', ['-v', command], { shell: true, encoding: 'utf8' });
  return result.status === 0;
}

function runTemp(command, args, filename, content) {
  const dir = mkdtempSync(join(tmpdir(), 'course-snippet-'));
  const path = join(dir, filename);
  try {
    writeFileSync(path, content);
    return spawnSync(command, [...args, path], { encoding: 'utf8' });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function snippetWhere(snippet) {
  const tab = snippet.tabIndex == null ? '' : ` tab[${snippet.tabIndex}]`;
  return `${snippet.file} block[${snippet.blockIndex}]${tab}`;
}

function goSourceForSnippet(code) {
  if (/^\s*package\s+\w+/m.test(code)) return code;
  if (/^\s*(import|type|const|var|func)\s/m.test(code)) return `package main\n\n${code}`;
  return `package main\n\nfunc _() {\n${code}\n}\n`;
}

function looksLikeShellTemplate(code) {
  return /<[^>\n]+>|\.\.\./.test(code);
}

function isToleratedGoFragmentError(message) {
  return /expected declaration, found|expected operand, found/.test(message);
}

async function validateSnippet(snippet, report, skipWarnings) {
  if (snippet.noCheck) return;
  const lang = snippet.lang;
  const where = snippetWhere(snippet);

  if (['js', 'jsx', 'javascript', 'ts', 'tsx', 'typescript'].includes(lang)) {
    const ts = await getTypeScript();
    if (!ts) {
      if (!skipWarnings.has('typescript')) {
        report.warn('snippets', 'TypeScript absent : snippets js/jsx/ts/tsx ignorés (`npm install typescript` pour activer ce check)');
        skipWarnings.add('typescript');
      }
      return;
    }
    const kind = lang === 'tsx' ? ts.ScriptKind.TSX
      : lang === 'jsx' ? ts.ScriptKind.JSX
        : lang === 'ts' || lang === 'typescript' ? ts.ScriptKind.TS
          : ts.ScriptKind.JS;
    const source = ts.createSourceFile(snippet.filename ?? `snippet.${lang}`, snippet.code, ts.ScriptTarget.Latest, true, kind);
    if (source.parseDiagnostics?.length) {
      const first = source.parseDiagnostics[0];
      report.error(where, `snippet ${lang} invalide : ${ts.flattenDiagnosticMessageText(first.messageText, ' ')}`);
    }
    return;
  }

  if (lang === 'json') {
    try {
      JSON.parse(snippet.code);
    } catch (err) {
      report.error(where, `snippet json invalide : ${err.message}`);
    }
    return;
  }

  if (['yaml', 'yml'].includes(lang)) {
    const yaml = await getYaml();
    if (!yaml) {
      if (!skipWarnings.has('yaml')) {
        report.warn('snippets', 'parseur YAML absent : snippets yaml/yml ignorés (`npm install yaml` pour activer ce check)');
        skipWarnings.add('yaml');
      }
      return;
    }
    try {
      yaml.parse(snippet.code);
    } catch (err) {
      report.error(where, `snippet yaml invalide : ${err.message}`);
    }
    return;
  }

  if (['bash', 'sh', 'shell'].includes(lang)) {
    if (looksLikeShellTemplate(snippet.code)) return;
    if (!commandExists('bash')) {
      if (!skipWarnings.has('bash')) {
        report.warn('snippets', 'bash absent : snippets shell ignorés');
        skipWarnings.add('bash');
      }
      return;
    }
    const result = runTemp('bash', ['-n'], 'snippet.sh', snippet.code);
    if (result.status !== 0) report.error(where, `snippet bash invalide : ${(result.stderr || result.stdout).trim().split('\n')[0]}`);
    return;
  }

  if (lang === 'php') {
    if (!commandExists('php')) {
      if (!skipWarnings.has('php')) {
        report.warn('snippets', 'php absent : snippets php ignorés');
        skipWarnings.add('php');
      }
      return;
    }
    const source = snippet.code.trimStart().startsWith('<?php') ? snippet.code : `<?php\n${snippet.code}`;
    const result = runTemp('php', ['-l'], 'snippet.php', source);
    if (result.status !== 0) report.error(where, `snippet php invalide : ${(result.stderr || result.stdout).trim().split('\n')[0]}`);
    return;
  }

  if (lang === 'go') {
    if (!commandExists('gofmt')) {
      if (!skipWarnings.has('go')) {
        report.warn('snippets', 'gofmt absent : snippets go ignorés');
        skipWarnings.add('go');
      }
      return;
    }
    const result = runTemp('gofmt', ['-e'], 'snippet.go', goSourceForSnippet(snippet.code));
    if (result.status !== 0) {
      const message = (result.stderr || result.stdout).trim().split('\n')[0];
      if (!isToleratedGoFragmentError(message)) report.error(where, `snippet go invalide : ${message}`);
    }
  }
}

async function validateSnippets(courseDir, report) {
  const snippets = await extractSnippets(courseDir);
  const skipWarnings = new Set();
  for (const snippet of snippets) {
    await validateSnippet(snippet, report, skipWarnings);
  }
}

// -------------------------------------------------------------- link scan

function scanLinks(text) {
  const anchors = [];
  const crossCourse = [];
  // href="#id" / href='#id' et markdown [txt](#id)
  for (const m of text.matchAll(/href=["']#([\w-]+)["']|\]\(#([\w-]+)\)/g)) {
    anchors.push(m[1] ?? m[2]);
  }
  // href="../slug/..." et markdown [txt](../slug/...)
  for (const m of text.matchAll(/href=["']\.\.\/([\w-]+)\/[^"']*["']|\]\(\.\.\/([\w-]+)\/[^)]*\)/g)) {
    crossCourse.push(m[1] ?? m[2]);
  }
  return { anchors, crossCourse };
}

// -------------------------------------------------------- config parsing

async function configChapterNames(courseDir) {
  const configPath = join(courseDir, 'course.config.js');
  if (!existsSync(configPath)) {
    return { error: 'course.config.js manquant', names: [], lastUpdated: null, project: null };
  }
  const src = await readFile(configPath, 'utf8');
  const names = [];
  // format moderne : load('00-intro')
  for (const m of src.matchAll(/load\(\s*['"]([^'"]+)['"]\s*\)/g)) names.push(m[1]);
  // format ancien : import x from './content/00-foo.js'
  for (const m of src.matchAll(/from\s+['"]\.\/content\/([^'"]+)\.js['"]/g)) {
    names.push(stripSuffix(`${m[1]}.js`).base);
  }
  const lastUpdated = src.match(/\blastUpdated\s*:\s*['"]([^'"]+)['"]/)?.[1] ?? null;
  const runningProject = src.match(/\brunningProject\s*:\s*['"]([^'"]+)['"]/)?.[1] ?? null;
  return { error: null, names, lastUpdated, project: parseProjectField(src), runningProject };
}

/**
 * Lit le champ optionnel `project` de course.config.js :
 *   project: { id: 'your-project', from: 'first-step', to: 'last-step' }
 *
 * Lecture par expression régulière plutôt que par import, comme pour la liste
 * des chapitres : le champ est un littéral, et l'import du config exécuterait
 * le chargement de tous les chapitres pour une donnée que la source porte déjà.
 */
function parseProjectField(src) {
  const block = src.match(/\bproject\s*:\s*\{([^}]*)\}/)?.[1];
  if (!block) return null;
  const scalar = (key) => block.match(new RegExp(`\\b${key}\\s*:\\s*['"]([^'"]+)['"]`))?.[1] ?? null;
  const list = block.match(/\boptions\s*:\s*\[([^\]]*)\]/)?.[1] ?? '';
  return {
    id: scalar('id'),
    from: scalar('from'),
    to: scalar('to'),
    options: [...list.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]),
  };
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year
    && date.getMonth() === month - 1
    && date.getDate() === day;
}

// ------------------------------------------------ taxonomie des `resources`
//
// Les titres de groupe forment un ensemble fermé : deux libellés différents
// pour le même rôle se lisent, à l'écran, comme deux rubriques distinctes.
// Un chapitre de contenu scope sa doc à son sujet ; le chapitre de clôture
// récapitule le cours entier et dispose de trois rubriques en plus.

const CHAPTER_DOC_TITLES = new Set([
  '\u{1F4D6} Documentation officielle de ce chapitre',
  '\u{1F4D6} Official documentation for this chapter',
]);

const SHARED_GROUP_TITLES = [
  '\u{1F4DD} Articles & références', '\u{1F4DD} Articles & references',
  '\u{1F4DA} Livres', '\u{1F4DA} Books',
  '\u{1F3A5} Vidéos & confs', '\u{1F3A5} Talks & videos',
  '\u{1F6E0} Outils', '\u{1F6E0} Tools',
  '\u{1F517} Sur cette plateforme', '\u{1F517} On this platform',
];

const CHAPTER_GROUP_TITLES = new Set([...CHAPTER_DOC_TITLES, ...SHARED_GROUP_TITLES]);

const CLOSING_GROUP_TITLES = new Set([
  ...SHARED_GROUP_TITLES,
  '\u{1F4D6} Documentation officielle', '\u{1F4D6} Official documentation',
  '\u{1F393} Cours', '\u{1F393} Courses',
  '\u{1F465} Communautés', '\u{1F465} Communities',
]);

// Densité voulue par chapitre de contenu. En dessous, la rubrique n'oriente
// pas ; au-dessus, elle redevient la liste fourre-tout qu'on a voulu quitter.
const MIN_LINKS = SITE.resourcePolicy?.minLinks ?? 1;
const MAX_LINKS = SITE.resourcePolicy?.maxLinks ?? Infinity;

function isClosingChapter(file) {
  return /(^|\/)99-/.test(file);
}

// ----------------------------------------------------- chapter validation

// Bloc `cloud-hierarchy` : forme des vues, des nœuds et des rattachements.
// Fiches technique et de coût : un champ manquant ne casse pas le rendu, il
// fait juste disparaître une ligne que le lecteur attendait (l'image à lancer,
// la commande qui arrête la facture). D'où ces contrôles.
function validateTechSheet(block, at, report) {
  if (!block.image) report.error(at, 'tech-sheet sans `image`');
  if (block.facts != null && !Array.isArray(block.facts)) report.error(at, 'tech-sheet : `facts` doit être un tableau');
  (Array.isArray(block.facts) ? block.facts : []).forEach((fact, i) => {
    if (!fact?.label || fact?.value == null) report.error(at, `tech-sheet facts[${i}] sans \`label\` ou \`value\``);
  });
  if (block.env != null && !Array.isArray(block.env)) report.error(at, 'tech-sheet : `env` doit être un tableau');
  const names = new Set();
  (Array.isArray(block.env) ? block.env : []).forEach((variable, i) => {
    if (!variable?.name) report.error(at, `tech-sheet env[${i}] sans \`name\``);
    else if (names.has(variable.name)) report.error(at, `tech-sheet : variable \`${variable.name}\` en double`);
    else names.add(variable.name);
    if (!variable?.role) report.warn(at, `tech-sheet env[${i}] sans \`role\``);
  });
  if (!block.facts?.length && !block.env?.length) report.error(at, 'tech-sheet sans `facts` ni `env`');
}

function validateCostSheet(block, at, report) {
  if (!Array.isArray(block.resources) || block.resources.length === 0) report.error(at, 'cost-sheet sans `resources`');
  (Array.isArray(block.resources) ? block.resources : []).forEach((resource, i) => {
    if (!resource?.name || !resource?.price) report.error(at, `cost-sheet resources[${i}] sans \`name\` ou \`price\``);
  });
  if (!block.estimate) report.error(at, 'cost-sheet sans `estimate`');
  if (!Array.isArray(block.teardown) || block.teardown.length === 0) report.error(at, 'cost-sheet sans `teardown` (comment tout détruire)');
  if (block.source && !/^https:\/\//.test(block.source.href || '')) report.error(at, 'cost-sheet : `source.href` doit être une URL https');
}

// Le validateur ne monte pas la simulation (pas de DOM ici) : il vérifie que le
// bloc porte bien l'objet de defineSim(). Le montage réel se teste avec
// scripts/check-sims.mjs.
function validateSim(block, at, report, simNames) {
  const sim = block.sim;
  if (!sim || sim.kind !== 'sim' || typeof sim.mount !== 'function') {
    report.error(at, 'sim : `sim` doit être l\'objet renvoyé par defineSim() (shared/js/sims/core.js)');
    return;
  }
  if (!sim.name) report.error(at, 'sim : defineSim() appelé sans nom');
  else if (simNames.has(sim.name)) report.error(at, `sim : nom "${sim.name}" déjà utilisé dans ce cours (le registre les confondrait)`);
  else simNames.add(sim.name);
}

// Un id dupliqué ou une cible inexistante ne casse pas le rendu : le niveau
// visé ne s'allume simplement jamais. D'où le contrôle ici.
const HIERARCHY_TONES = new Set(['accent', 'secondary', 'success', 'warning', 'pink', 'danger']);
const HIERARCHY_KINDS = new Set(['identity', 'billing']);

function validateCloudHierarchy(block, at, report) {
  if (!block.label) report.error(at, 'cloud-hierarchy sans `label` (alternative textuelle)');
  if (!Array.isArray(block.views) || block.views.length === 0) {
    report.error(at, 'cloud-hierarchy sans `views`');
    return;
  }
  const viewIds = new Set();
  block.views.forEach((view, vi) => {
    const vat = `${at} views[${vi}]`;
    if (!view.id) report.error(vat, 'vue sans `id`');
    else if (viewIds.has(view.id)) report.error(vat, `id de vue dupliqué : "${view.id}"`);
    else viewIds.add(view.id);
    if (block.views.length > 1 && !view.title) report.error(vat, 'vue sans `title` (libellé d\'onglet)');
    if (!view.root) {
      report.error(vat, 'vue sans `root`');
      return;
    }
    const nodeIds = new Set();
    const walk = (node, path) => {
      if (!node || typeof node !== 'object') {
        report.error(path, 'nœud invalide');
        return;
      }
      if (!node.id) report.error(path, 'nœud sans `id`');
      else if (nodeIds.has(node.id)) report.error(path, `id de nœud dupliqué : "${node.id}"`);
      else nodeIds.add(node.id);
      if (!node.kind) report.error(path, 'nœud sans `kind` (nom du niveau)');
      if (!node.name) report.error(path, 'nœud sans `name`');
      if (!node.role) report.warn(path, 'nœud sans `role`');
      if (node.tone && !HIERARCHY_TONES.has(node.tone)) report.error(path, `\`tone\` inconnu : "${node.tone}"`);
      if (node.children != null && !Array.isArray(node.children)) report.error(path, '`children` doit être un tableau');
      (node.children || []).forEach((child, ci) => walk(child, `${path}.children[${ci}]`));
    };
    walk(view.root, `${vat} root`);
    if (view.selected && !nodeIds.has(view.selected)) report.error(vat, `\`selected\` vise un nœud absent : "${view.selected}"`);
    (view.attachments || []).forEach((attachment, ai) => {
      const aat = `${vat} attachments[${ai}]`;
      if (!HIERARCHY_KINDS.has(attachment.kind)) report.error(aat, `\`kind\` attendu identity ou billing, reçu "${attachment.kind}"`);
      if (!attachment.title) report.error(aat, 'rattachement sans `title`');
      if (!Array.isArray(attachment.targets) || attachment.targets.length === 0) {
        report.error(aat, 'rattachement sans `targets`');
        return;
      }
      attachment.targets.forEach((target) => {
        if (!nodeIds.has(target)) report.error(aat, `cible absente de la vue : "${target}"`);
      });
    });
  });
}

function validateChapter(chapter, file, knownTypes, report) {
  const info = { id: chapter?.id, blockCount: 0, quiz: [], chapter, hasResources: false, resourceCount: 0, resourceHrefs: new Set() };
  if (!chapter || typeof chapter !== 'object') {
    report.error(file, 'export default absent ou invalide');
    return info;
  }
  if (!chapter.id) report.error(file, 'chapitre sans `id`');
  if (!chapter.title) report.error(file, 'chapitre sans `title`');
  if (!Array.isArray(chapter.blocks)) {
    report.error(file, 'chapitre sans tableau `blocks`');
    return info;
  }
  info.blockCount = chapter.blocks.length;
  chapter.blocks.forEach((block, i) => {
    const at = `${file} block[${i}]`;
    if (!block || !block.type) {
      report.error(at, 'block sans `type`');
      return;
    }
    if (!knownTypes.has(block.type)) {
      report.error(at, `type de block inconnu du registre : "${block.type}"`);
    }
    if (block.type === 'resources') {
      info.hasResources = true;
      const closing = isClosingChapter(file);
      const allowed = closing ? CLOSING_GROUP_TITLES : CHAPTER_GROUP_TITLES;
      if (!Array.isArray(block.groups) || block.groups.length === 0) {
        report.error(at, 'resources sans `groups`');
        return;
      }
      block.groups.forEach((group, gi) => {
        const gat = `${at} group[${gi}]`;
        if (!group.title) {
          report.warn(gat, 'groupe de resources sans `title`');
        } else if (SITE.resourcePolicy?.strictTaxonomy && !allowed.has(group.title)) {
          report.error(gat, `titre de groupe hors taxonomie : "${group.title}"`);
        } else if (SITE.resourcePolicy?.strictTaxonomy && gi === 0 && !closing && !CHAPTER_DOC_TITLES.has(group.title)) {
          report.error(gat, `premier groupe : attendu la doc officielle du chapitre, trouvé "${group.title}"`);
        }
        if (!Array.isArray(group.items) || group.items.length === 0) {
          report.error(gat, 'groupe de resources sans `items`');
          return;
        }
        group.items.forEach((item, ii) => {
          const iat = `${gat} item[${ii}]`;
          if (!item?.href) {
            report.error(iat, 'lien sans `href`');
          } else if (!/^(https?:\/\/|\.\.\/|#)/.test(item.href)) {
            report.error(iat, `href ni externe ni interne : "${item.href}"`);
          }
          if (item?.href) {
            if (info.resourceHrefs.has(item.href)) {
              report.error(iat, `lien répété dans le même chapitre : ${item.href}`);
            }
            info.resourceHrefs.add(item.href);
          }
          info.resourceCount += 1;
          if (!item?.label) report.error(iat, 'lien sans `label`');
          if (!item?.note) report.warn(iat, `lien sans \`note\` : ${item?.href ?? '?'}`);
          // setInline() bascule sur innerHTML dès qu'un champ contient '<' :
          // dans ce cas seulement, un '&' nu casse le parsing du reste.
          for (const [field, value] of [['label', item?.label], ['note', item?.note]]) {
            if (typeof value !== 'string' || !value.includes('<')) continue;
            if (/&(?!(amp|lt|gt|quot|nbsp|#\d+);)/.test(value)) {
              report.error(iat, `\`${field}\` : '&' non échappé dans un champ interprété comme du HTML`);
            }
          }
        });
      });
    }
    if (block.type === 'wall' && !block.symptom && !block.text) {
      report.error(at, 'wall sans symptom ou text');
    }
    if (['project-step', 'projectStep'].includes(block.type)) {
      if (!block.title) report.error(at, 'project-step sans title');
      if (!Array.isArray(block.doneWhen) || block.doneWhen.length === 0) report.error(at, 'project-step sans doneWhen');
    }
    if (block.type === 'exercise') {
      if (!block.title) report.error(at, 'exercise sans title');
      const parts = Array.isArray(block.solution?.tabs) ? block.solution.tabs : [block.solution];
      if (!parts.length || parts.some((part) => !part?.lang || typeof part.code !== 'string')) {
        report.error(at, 'exercise : solution doit définir lang/code ou des tabs lang/code');
      }
    }
    if (block.type === 'cloud-hierarchy') validateCloudHierarchy(block, at, report);
    if (block.type === 'tech-sheet') validateTechSheet(block, at, report);
    if (block.type === 'cost-sheet') validateCostSheet(block, at, report);
    if (block.type === 'code') {
      const parts = Array.isArray(block.tabs) ? block.tabs.map((tab, ti) => [tab, `${at} tabs[${ti}]`]) : [[block, at]];
      for (const [part, pat] of parts) {
        if (part?.run !== undefined && !/^https:\/\//.test(part.run?.href || '')) report.error(pat, 'code : `run.href` doit être une URL https');
        if (part?.output !== undefined && (typeof part.output?.text !== 'string' || !part.output.text.trim())) report.error(pat, 'code : `output.text` doit être le texte réellement affiché par le programme');
      }
    }
    if (block.type === 'sim') {
      // Un registre par langue : la version .en.js d'un chapitre réutilise les mêmes simulations.
      const lang = stripSuffix(file).lang || '_';
      report.simNames ??= {};
      report.simNames[lang] ??= new Set();
      validateSim(block, at, report, report.simNames[lang]);
    }
    if (block.type === 'quiz') {
      if (!Array.isArray(block.questions) || block.questions.length === 0) {
        report.error(at, 'quiz sans `questions`');
        return;
      }
      block.questions.forEach((q, qi) => {
        const qat = `${at} q[${qi}]`;
        if (!q.q) report.warn(qat, 'question sans texte `q`');
        if (!Array.isArray(q.options) || q.options.length < 2) {
          report.error(qat, 'quiz : moins de 2 `options`');
          return;
        }
        if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length) {
          report.error(qat, `quiz : index \`correct\` invalide (${q.correct} pour ${q.options.length} options)`);
        }
        if (new Set(q.options.map(String)).size !== q.options.length) {
          report.warn(qat, 'quiz : options dupliquées');
        }
        if (!q.explanation) report.warn(qat, 'quiz : `explanation` manquante');
        info.quiz.push({ block: i, question: qi, correct: q.correct, optionCount: q.options.length });
      });
    }
  });
  // Densité : seulement sur les chapitres de contenu. Le chapitre de clôture
  // récapitule le cours entier et compte légitimement plusieurs dizaines de liens.
  if (info.hasResources && !isClosingChapter(file)
      && (info.resourceCount < MIN_LINKS || info.resourceCount > MAX_LINKS)) {
    report.error(file, `resources : ${info.resourceCount} lien(s), attendu entre ${MIN_LINKS} et ${MAX_LINKS}`);
  }
  return info;
}

// ------------------------------------------------- projet fil rouge (n° 10)

/** Blocs `wall` / `project-step` d'un chapitre, dans l'ordre où ils s'y trouvent. */
// ---------------------------------------------------------------- report

function makeReport(course) {
  const entries = [];
  return {
    course,
    entries,
    error: (where, msg) => entries.push({ level: 'ERREUR', where, msg }),
    warn: (where, msg) => entries.push({ level: 'warn', where, msg }),
    get errorCount() { return entries.filter((e) => e.level === 'ERREUR').length; },
    get warnCount() { return entries.filter((e) => e.level === 'warn').length; },
  };
}

// ------------------------------------------------------------ per course

async function validateCourse(slug, knownTypes, allCourseSlugs) {
  const report = makeReport(slug);
  const courseDir = join(COURSES_DIR, slug);
  const contentDir = join(courseDir, 'content');

  if (!existsSync(contentDir)) {
    report.error(slug, 'pas de dossier content/');
    return report;
  }
  // les fichiers _*.js sont des helpers partagés du cours, pas des chapitres
  const files = (await readdir(contentDir)).filter((f) => f.endsWith('.js') && !f.startsWith('_')).sort();
  if (files.length === 0) {
    report.error(slug, 'content/ est vide');
    return report;
  }

  // --- import de chaque chapitre + collecte
  const sources = new Map();
  const byBase = new Map(); // base -> { en?: info, fr?: info, plain?: info }
  const chapterIds = new Set();

  for (const file of files) {
    const path = join(contentDir, file);
    sources.set(file, await readFile(path, 'utf8'));
    let chapter;
    try {
      chapter = (await import(pathToFileURL(path).href)).default;
    } catch (err) {
      report.error(file, `échec d'import : ${err.message.split('\n')[0]}`);
      continue;
    }
    const info = validateChapter(chapter, file, knownTypes, report);
    if (info.id) chapterIds.add(info.id);
    const { base, lang } = stripSuffix(file);
    if (!byBase.has(base)) byBase.set(base, {});
    byBase.get(base)[lang ?? 'plain'] = info;
  }

  // --- références de fin de chapitre
  // Chaque chapitre doit se terminer par ses propres liens ; le récapitulatif du
  // chapitre de clôture ne remplace pas les références du chapitre en cours.
  for (const [base, langs] of byBase) {
    if (base.startsWith('99-')) continue;
    for (const [lang, info] of Object.entries(langs)) {
      if (!info || info.hasResources) continue;
      const name = lang === 'plain' ? `${base}.js` : `${base}.${lang}.js`;
      report.warn(name, 'chapitre sans bloc `resources` de fin de chapitre');
    }
  }

  // --- parité fr/en
  const isBilingual = [...byBase.values()].some((v) => v.en || v.fr);
  if (isBilingual) {
    for (const [base, langs] of byBase) {
      if (langs.plain) report.warn(`${base}.js`, 'fichier sans suffixe de langue dans un cours bilingue');
      if (langs.en && !langs.fr) report.warn(base, 'version .fr.js manquante (fallback .en.js utilisé)');
      if (langs.fr && !langs.en) report.warn(base, 'version .en.js manquante (fallback .fr.js utilisé)');
      if (langs.en && langs.fr) {
        const translationWarning = translationSuspicion(langs.en.chapter, langs.fr.chapter);
        if (translationWarning) report.warn(`${base}.fr.js`, translationWarning);
        if (langs.en.id !== langs.fr.id) {
          report.error(base, `ids de chapitre divergents fr/en : "${langs.fr.id}" vs "${langs.en.id}"`);
        }
        if (langs.en.blockCount !== langs.fr.blockCount) {
          report.warn(base, `nombre de blocks divergent : ${langs.fr.blockCount} (fr) vs ${langs.en.blockCount} (en)`);
        }
        if (langs.en.quiz.length !== langs.fr.quiz.length) {
          report.warn(base, `nombre de questions de quiz divergent : ${langs.fr.quiz.length} (fr) vs ${langs.en.quiz.length} (en)`);
        } else {
          langs.en.quiz.forEach((qe, i) => {
            const qf = langs.fr.quiz[i];
            if (qe.correct !== qf.correct) {
              report.error(base, `quiz block[${qe.block}] q[${qe.question}] : réponse \`correct\` divergente fr/en (${qf.correct} vs ${qe.correct}) — l'une des deux est fausse`);
            }
          });
        }
      }
    }
  }

  // --- config ↔ fichiers
  const {
    error: cfgError,
    names: cfgNames,
    lastUpdated,
    project: projectField,
    runningProject,
  } = await configChapterNames(courseDir);
  if (cfgError) {
    report.error(slug, cfgError);
  } else {
    if (!lastUpdated) {
      report.error('course.config.js', 'métadonnée `lastUpdated` manquante');
    } else if (!isValidIsoDate(lastUpdated)) {
      report.error('course.config.js', '`lastUpdated` doit utiliser une date ISO valide (YYYY-MM-DD)');
    }
    const fileBases = new Set(byBase.keys());
    for (const name of cfgNames) {
      if (!fileBases.has(name)) report.error('course.config.js', `chapitre "${name}" déclaré mais aucun fichier content/${name}*.js`);
    }
    const declared = new Set(cfgNames);
    for (const base of fileBases) {
      if (!declared.has(base)) report.warn(`content/${base}*.js`, 'fichier présent mais non déclaré dans course.config.js');
    }
  }

  // Site-specific project contracts are optional; the shared validator has no
  // knowledge of a particular project's vocabulary or API.
  if (SITE.projectValidator) {
    const { validateProject } = await import(pathToFileURL(join(ROOT, SITE.projectValidator)).href);
    await validateProject({ project: projectField, runningProject, chapterOrder: cfgNames, byBase, sources, report });
  }

  // --- liens
  for (const [file, text] of sources) {
    const { anchors, crossCourse } = scanLinks(text);
    for (const a of anchors) {
      if (!chapterIds.has(a)) report.warn(file, `anchor interne "#${a}" ne correspond à aucun id de chapitre du cours`);
    }
    for (const c of crossCourse) {
      if (!allCourseSlugs.has(c)) report.error(file, `lien inter-cours "../${c}/" : cours inexistant`);
    }
  }

  // --- cohérence de versions
  const versions = scanVersions(sources);
  for (const [tech, byVersion] of versions) {
    if (byVersion.size > 1) {
      const detail = [...byVersion.entries()]
        .map(([v, fs]) => `${tech} ${v} (${fs.size} fichier${fs.size > 1 ? 's' : ''})`)
        .join(', ');
      report.warn(slug, `versions mélangées : ${detail}`);
    }
  }

  // --- aperçu de partage (contrôle n° 11)
  await validateOg(slug, courseDir, report);

  if (CHECK_SNIPPETS) {
    await validateSnippets(courseDir, report);
  }

  return report;
}

/**
 * WhatsApp, Slack, LinkedIn… ne lisent que le HTML statique de la page : son
 * bloc Open Graph et son image doivent suivre site/courses.js, sinon un lien
 * partagé annonce d'anciennes heures ou un ancien nombre de chapitres.
 */
async function validateOg(slug, courseDir, report) {
  if (!SITE.openGraph) return;
  const course = (await loadCatalogue()).find((c) => c.slug === slug);
  if (!course) return; // l'absence du catalogue est signalée par validateCatalogue
  const fix = `lance node scripts/build-og.mjs ${slug}`;
  const html = await readFile(join(courseDir, 'index.html'), 'utf8').catch(() => '');
  if (!html.includes(OG_START)) {
    report.error('index.html', `aperçu de partage absent : ${fix}`);
    return;
  }
  if (!html.includes(ogBlock(await ogFields(course)))) {
    report.error('index.html', `aperçu de partage périmé, le catalogue a changé : ${fix}`);
  }
  if (!existsSync(join(courseDir, OG_IMAGE))) {
    report.error(OG_IMAGE, `image d'aperçu absente : ${fix}`);
  }
}

// ------------------------------------------------------------------ main

const knownTypes = await loadRegistryTypes();
const allDirs = (await readdir(COURSES_DIR, { withFileTypes: true }))
  .filter((d) => d.isDirectory() && (d.name !== '_template' || process.argv.includes('--include-template')))
  .map((d) => d.name);
const allCourseSlugs = new Set(allDirs);

const targets = args.length > 0 ? args : allDirs;
for (const t of targets) {
  if (!allCourseSlugs.has(t)) {
    console.error(`Cours inconnu : ${t}`);
    process.exit(2);
  }
}

// Catalogue ↔ dossiers de cours (uniquement en mode "tous les cours")
const globalReport = makeReport('(global)');
if (args.length === 0) {
  if (SITE.catalogue) {
    const catalogued = await validateCatalogue(globalReport, allCourseSlugs);
    await validatePaths(globalReport, allCourseSlugs, catalogued);
  }
}

/**
 * site/courses.js est la source unique des métadonnées de cours :
 * la page catalogue et l'accueil en rendent les cartes. Un champ manquant ou
 * un `chapters` désynchronisé de course.config.js casse l'affichage ou la
 * progression, donc tout est vérifié ici. Retourne les slugs catalogués.
 */
async function validateCatalogue(report, courseSlugs) {
  const where = 'site/courses.js';
  const LEVELS = ['beginner', 'intermediate', 'advanced'];
  let courses;
  try {
    ({ COURSES: courses } = await import(pathToFileURL(join(ROOT, 'site/courses.js')).href));
  } catch (e) {
    report.error(where, `import impossible : ${e.message}`);
    return new Set();
  }
  if (!Array.isArray(courses)) {
    report.error(where, 'COURSES doit être un tableau');
    return new Set();
  }

  // Sujets et thèmes doivent avoir une entrée d'interface, sinon le cours est infiltrable
  const coursesHtml = await readFile(join(ROOT, 'courses.html'), 'utf8');
  const uiSubjects = new Set([...coursesHtml.matchAll(/data-subject="([\w-]+)"/g)].map((m) => m[1]));
  const uiTopics = new Set([...coursesHtml.matchAll(/data-filter="([\w-]+)"/g)].map((m) => m[1]));

  const catalogued = new Set();
  for (const course of courses) {
    const slug = course?.slug;
    if (typeof slug !== 'string' || !slug) {
      report.error(where, 'entrée sans slug');
      continue;
    }
    if (catalogued.has(slug)) report.error(where, `slug dupliqué : ${slug}`);
    catalogued.add(slug);

    if (!courseSlugs.has(slug)) {
      report.error(where, `cours inexistant sur le disque : ${slug}`);
      continue;
    }

    for (const field of ['title', 'desc']) {
      if (!course?.[field]?.en || !course?.[field]?.fr) {
        report.error(where, `${slug} : ${field} doit avoir les clés "en" et "fr"`);
      }
    }
    if (!LEVELS.includes(course.level)) {
      report.error(where, `${slug} : level "${course.level}" inconnu (${LEVELS.join(', ')})`);
    }
    if (!(course.hours > 0)) report.error(where, `${slug} : hours doit être un nombre > 0`);
    // `added` classe les nouveautés de la page d'accueil
    if (!/^\d{4}-\d{2}-\d{2}$/.test(course.added || '')) {
      report.error(where, `${slug} : added doit être une date YYYY-MM-DD`);
    }
    if (!Array.isArray(course.tags) || course.tags.length === 0) {
      report.error(where, `${slug} : tags doit être un tableau non vide`);
    }
    if (typeof course.icon !== 'string' || !course.icon.includes('<svg')) {
      report.error(where, `${slug} : icon doit être un SVG inline`);
    }
    for (const field of ['from', 'to']) {
      if (!/^#[0-9a-f]{3,8}$/i.test(course[field] || '')) {
        report.error(where, `${slug} : ${field} doit être une couleur hexadécimale`);
      }
    }
    if (!uiSubjects.has(course.subject)) {
      report.error(where, `${slug} : subject "${course.subject}" sans entrée dans le tiroir de courses.html`);
    }
    if (!uiTopics.has(course.topic)) {
      report.error(where, `${slug} : topic "${course.topic}" sans chip dans courses.html`);
    }

    // `chapters` pilote la complétion affichée sur les cartes et les parcours
    const { names } = await configChapterNames(join(COURSES_DIR, slug));
    if (names.length > 0 && Number(course.chapters) !== names.length) {
      report.error(where, `${slug} : chapters=${course.chapters} mais course.config.js déclare ${names.length} chapitres`);
    }
  }

  for (const slug of courseSlugs) {
    if (slug === '_template') continue;
    if (!catalogued.has(slug)) report.warn(where, `cours "${slug}" absent du catalogue`);
  }
  return catalogued;
}

/**
 * Parcours d'apprentissage : chaque étape est résolue dans COURSES au rendu,
 * donc un slug doit exister à la fois comme dossier et comme entrée de catalogue.
 * Aucun warning pour les cours hors parcours : plusieurs en sont exclus volontairement.
 */
async function validatePaths(report, courseSlugs, cataloguedSlugs) {
  const where = 'site/paths.js';
  let paths;
  try {
    ({ LEARNING_PATHS: paths } = await import(pathToFileURL(join(ROOT, 'site/paths.js')).href));
  } catch (e) {
    report.error(where, `import impossible : ${e.message}`);
    return;
  }
  if (!Array.isArray(paths)) {
    report.error(where, 'LEARNING_PATHS doit être un tableau');
    return;
  }

  const seenIds = new Set();
  for (const path of paths) {
    const id = path?.id || '(sans id)';
    if (!path?.id) report.error(where, 'parcours sans id');
    else if (seenIds.has(path.id)) report.error(where, `id de parcours dupliqué : ${path.id}`);
    else seenIds.add(path.id);

    for (const field of ['title', 'desc']) {
      if (!path?.[field]?.en || !path?.[field]?.fr) {
        report.error(where, `${id} : ${field} doit avoir les clés "en" et "fr"`);
      }
    }

    if (!Array.isArray(path?.courses) || path.courses.length === 0) {
      report.error(where, `${id} : "courses" doit être un tableau non vide`);
      continue;
    }

    const seenSlugs = new Set();
    for (const slug of path.courses) {
      if (seenSlugs.has(slug)) report.error(where, `${id} : cours dupliqué dans le parcours : ${slug}`);
      seenSlugs.add(slug);
      if (!courseSlugs.has(slug)) report.error(where, `${id} : cours inexistant : ${slug}`);
      else if (!cataloguedSlugs.has(slug)) {
        report.error(where, `${id} : cours "${slug}" absent de site/courses.js (métadonnées introuvables au rendu)`);
      }
    }
  }
}

let totalErrors = 0;
let totalWarns = 0;
const reports = [globalReport];
for (const slug of targets.sort()) {
  reports.push(await validateCourse(slug, knownTypes, allCourseSlugs));
}

for (const r of reports) {
  if (r.entries.length === 0) {
    if (!QUIET && r.course !== '(global)') console.log(`✅ ${r.course}`);
    continue;
  }
  totalErrors += r.errorCount;
  totalWarns += r.warnCount;
  console.log(`\n${r.errorCount > 0 ? '❌' : '⚠️ '} ${r.course} — ${r.errorCount} erreur(s), ${r.warnCount} warning(s)`);
  for (const e of r.entries) {
    console.log(`   [${e.level}] ${e.where} — ${e.msg}`);
  }
}

console.log(`\n— ${targets.length} cours vérifiés : ${totalErrors} erreur(s), ${totalWarns} warning(s)`);
process.exit(totalErrors > 0 ? 1 : 0);
