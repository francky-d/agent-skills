import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

function stripSuffix(file) {
  const match = file.match(/^(.+?)\.(en|fr)\.js$/);
  if (match) return { base: match[1], lang: match[2] };
  return { base: file.replace(/\.js$/, ''), lang: null };
}

function pushSnippet(snippets, file, blockIndex, tabIndex, lang, code, meta = {}) {
  if (!code || typeof code !== 'string') return;
  snippets.push({
    file,
    blockIndex,
    tabIndex,
    lang: String(lang ?? '').toLowerCase(),
    code,
    noCheck: Boolean(meta.noCheck),
    filename: meta.filename,
  });
}

function collectCodeBlocks(chapter, file) {
  const snippets = [];
  if (!Array.isArray(chapter?.blocks)) return snippets;

  chapter.blocks.forEach((block, blockIndex) => {
    if (!block || block.type !== 'code') return;
    if (Array.isArray(block.tabs)) {
      block.tabs.forEach((tab, tabIndex) => {
        pushSnippet(snippets, file, blockIndex, tabIndex, tab.lang, tab.code, {
          noCheck: block.noCheck || tab.noCheck,
          filename: tab.filename,
        });
      });
      return;
    }
    pushSnippet(snippets, file, blockIndex, null, block.lang, block.code, {
      noCheck: block.noCheck,
      filename: block.filename,
    });
  });

  return snippets;
}

export async function extractSnippets(courseDir) {
  const contentDir = join(courseDir, 'content');
  if (!existsSync(contentDir)) return [];

  const files = (await readdir(contentDir))
    .filter((file) => file.endsWith('.js') && !file.startsWith('_'))
    .sort();

  const snippets = [];
  for (const file of files) {
    const path = join(contentDir, file);
    let chapter;
    try {
      chapter = (await import(`${pathToFileURL(path).href}?snippet=${Date.now()}`)).default;
    } catch {
      continue;
    }
    snippets.push(...collectCodeBlocks(chapter, file));
  }

  return snippets;
}

export async function extractSources(courseDir) {
  const contentDir = join(courseDir, 'content');
  if (!existsSync(contentDir)) return new Map();
  const files = (await readdir(contentDir))
    .filter((file) => file.endsWith('.js') && !file.startsWith('_'))
    .sort();
  const sources = new Map();
  for (const file of files) {
    sources.set(stripSuffix(file).base, await readFile(join(contentDir, file), 'utf8'));
  }
  return sources;
}
