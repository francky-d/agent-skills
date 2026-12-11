import SITE from '../../site/config.js';
/**
 * Aperçus de partage (Open Graph) des pages de cours.
 *
 * WhatsApp, Slack, LinkedIn, X… lisent le HTML de la page sans exécuter son
 * JavaScript : le titre, la description et l'image de l'aperçu doivent donc
 * être écrits en dur dans courses/<slug>/index.html. Ce module calcule ces
 * balises à partir de site/courses.js ; scripts/build-og.mjs les
 * écrit (avec l'image), scripts/validate-courses.mjs vérifie qu'elles suivent
 * le catalogue.
 */

import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// Les robots exigent des URL absolues pour og:url et og:image.
export const SITE_URL = (process.env.OG_SITE_URL || SITE.publicUrl || '').replace(/\/+$/, '');

export const OG_START = '<!-- og:start — généré par scripts/build-og.mjs, ne pas éditer à la main -->';
export const OG_END = '<!-- og:end -->';
export const OG_IMAGE = 'og.jpg';
export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

// Un aperçu n'a qu'une langue. Un cours bilingue s'annonce dans celle de son
// public principal ; un cours monolingue, dans la sienne.
export const BILINGUAL_PREVIEW_LANG = 'fr';

const LOCALES = { fr: 'fr_FR', en: 'en_US' };
const DESCRIPTION_MAX = 200;

let catalogue;
let strings;

export async function loadCatalogue() {
  catalogue ??= (await import(pathToFileURL(join(ROOT, 'site/courses.js')).href)).COURSES;
  return catalogue;
}

async function loadStrings() {
  if (!strings) {
    const load = async (lang) => (await import(pathToFileURL(join(ROOT, `shared/strings/${lang}.js`)).href)).default;
    strings = { en: { ...await load('en'), ...SITE.strings?.en }, fr: { ...await load('fr'), ...SITE.strings?.fr } };
  }
  return strings;
}

/**
 * Langues du contenu d'un cours : fichiers `.fr.js` / `.en.js` dans content/,
 * sinon le champ `lang:` de course.config.js, sinon l'attribut lang de index.html.
 */
export async function courseLanguages(slug) {
  const dir = join(ROOT, 'courses', slug);
  const files = existsSync(join(dir, 'content')) ? await readdir(join(dir, 'content')) : [];
  const langs = ['fr', 'en'].filter((l) => files.some((f) => f.endsWith(`.${l}.js`)));
  if (langs.length > 0) return langs;
  const config = await readFile(join(dir, 'course.config.js'), 'utf8').catch(() => '');
  const fromConfig = config.match(/^\s*lang:\s*['"](en|fr)['"]/m)?.[1];
  if (fromConfig) return [fromConfig];
  const html = await readFile(join(dir, 'index.html'), 'utf8').catch(() => '');
  return [html.match(/<html[^>]*\blang="(en|fr)"/)?.[1] ?? 'en'];
}

function escapeAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function truncate(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max / 2)).replace(/[\s,;:—–-]+$/, '')}…`;
}

/**
 * Tout ce que l'aperçu d'un cours affiche, dans la langue de l'aperçu.
 * `version` change dès qu'un élément visible de l'image change : il sert de
 * paramètre ?v= à og:image, pour que les robots, qui gardent les images en
 * cache, rechargent la nouvelle.
 */
export async function ogFields(course) {
  if (!/^https?:\/\//.test(SITE_URL)) throw new Error('Set site/config.js publicUrl or OG_SITE_URL before generating share previews');
  const langs = await courseLanguages(course.slug);
  const lang = langs.length > 1 ? BILINGUAL_PREVIEW_LANG : langs[0];
  const s = (await loadStrings())[lang];
  const pick = (value) => value?.[lang] ?? value?.en ?? value?.fr ?? '';

  const title = pick(course.title);
  const level = s[`level_${course.level}`] ?? course.level;
  const chapters = s.meta_chapters.replace('{n}', course.chapters);
  const hours = s.meta_hours.replace('{n}', Number(course.hours).toLocaleString(lang)); // 4,5 en français
  const siteName = s.cat_logo.replace(/^[^\p{L}]+/u, '');
  const metaLine = `${chapters} · ${hours} · ${level}`;
  const description = `${metaLine} — ${truncate(pick(course.desc), DESCRIPTION_MAX - metaLine.length - 3)}`;

  const tags = (course.tags ?? []).slice(0, 5);
  const card = { lang, title, level, chapters, hours, tags, siteName, from: course.from, to: course.to, icon: course.icon };
  const version = createHash('sha256').update(JSON.stringify(card)).digest('hex').slice(0, 10);
  const url = `${SITE_URL}/courses/${course.slug}/`;

  return {
    lang,
    langs,
    title,
    description,
    siteName,
    url,
    image: `${url}${OG_IMAGE}?v=${version}`,
    card,
  };
}

/** Le bloc de balises inséré dans le <head> de courses/<slug>/index.html. */
export function ogBlock(fields) {
  const meta = (attr, key, content) => `  <meta ${attr}="${key}" content="${escapeAttr(content)}">`;
  const lines = [
    `  ${OG_START}`,
    meta('name', 'description', fields.description),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', fields.siteName),
    meta('property', 'og:locale', LOCALES[fields.lang]),
    ...fields.langs.filter((l) => l !== fields.lang).map((l) => meta('property', 'og:locale:alternate', LOCALES[l])),
    meta('property', 'og:url', fields.url),
    meta('property', 'og:title', fields.title),
    meta('property', 'og:description', fields.description),
    meta('property', 'og:image', fields.image),
    meta('property', 'og:image:type', 'image/jpeg'),
    meta('property', 'og:image:width', OG_WIDTH),
    meta('property', 'og:image:height', OG_HEIGHT),
    meta('property', 'og:image:alt', fields.title),
    meta('name', 'twitter:card', 'summary_large_image'),
    `  ${OG_END}`,
  ];
  return lines.join('\n');
}

/**
 * Pose le bloc et le <title> dans le HTML d'une page de cours : remplace le
 * bloc existant, sinon l'insère juste après </title>.
 */
export function injectOg(html, fields) {
  // Remplacements par fonction : un `$` dans un titre ou une description ne
  // doit pas être lu comme un motif de remplacement.
  const block = ogBlock(fields);
  const out = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeAttr(fields.title)}</title>`);
  const existing = new RegExp(`[ \\t]*${escapeRegExp(OG_START)}[\\s\\S]*?${escapeRegExp(OG_END)}`);
  if (existing.test(out)) return out.replace(existing, () => block);
  return out.replace(/<\/title>\n/, (m) => `${m}${block}\n`);
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
