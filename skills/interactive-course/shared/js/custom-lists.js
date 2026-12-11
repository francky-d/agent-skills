import { storage } from './storage.js';
/**
 * The reader's own course lists — personal, unordered-by-nobody-but-them
 * counterparts to the curated learning paths in site/paths.js.
 *
 * Persisted under a single localStorage key so a list is one read and one
 * write, never a scan of the whole store:
 *   courses-custom-lists → { v: 1, lists: [{ id, name, courses: [slug] }] }
 *
 * Storage-only: no DOM, no i18n, no course metadata. A slug is kept verbatim
 * even if the course later disappears from the catalogue — the renderer drops
 * unknown slugs at paint time rather than this module silently rewriting what
 * the reader saved.
 *
 * Nothing here throws: a blocked or corrupted localStorage reads as "no list"
 * and writes are dropped, so the page degrades to the curated paths alone.
 */

const KEY = 'courses-custom-lists';
const SHAPE = 1;
const NAME_MAX = 60;

/** Every stored list, in the reader's order (creation order until they move one). Always an array. */
export function readLists() {
  try {
    const raw = JSON.parse(storage.getItem(KEY) || 'null');
    if (!raw || !Array.isArray(raw.lists)) return [];
    return raw.lists.filter(isList).map(normalise);
  } catch {
    return [];
  }
}

export function getList(id) {
  return readLists().find((l) => l.id === id) || null;
}

export function createList(name) {
  const list = { id: newId(), name: cleanName(name), courses: [] };
  write([...readLists(), list]);
  return list;
}

export function renameList(id, name) {
  return update(id, (list) => ({ ...list, name: cleanName(name) }));
}

export function deleteList(id) {
  return write(readLists().filter((l) => l.id !== id));
}

/** Replaces the list's courses wholesale — what the course picker submits. */
export function setCourses(id, slugs) {
  return update(id, (list) => ({ ...list, courses: dedupe(slugs) }));
}

export function removeCourse(id, slug) {
  return update(id, (list) => ({ ...list, courses: list.courses.filter((s) => s !== slug) }));
}

/** Ids of the lists a course belongs to. */
export function listsWithCourse(slug) {
  return readLists().filter((l) => l.courses.includes(slug)).map((l) => l.id);
}

export function isSaved(slug) {
  return readLists().some((l) => l.courses.includes(slug));
}

/**
 * Sets, in one write, exactly which lists hold `slug`. Membership is the only
 * thing touched: a list the course is added to keeps its order and gains the
 * course at the end, and every other course stays where it was.
 */
export function setMembership(slug, listIds) {
  const wanted = new Set(listIds);
  return write(
    readLists().map((list) => {
      const has = list.courses.includes(slug);
      if (wanted.has(list.id) === has) return list;
      return {
        ...list,
        courses: has ? list.courses.filter((s) => s !== slug) : [...list.courses, slug],
      };
    }),
  );
}

/**
 * Puts a list at position `to` among all lists, clamped to the ends. This is
 * the order lists.html and the dashboard draw them in.
 */
export function moveList(id, to) {
  const lists = readLists();
  const from = lists.findIndex((l) => l.id === id);
  if (from === -1) return false;
  const target = Math.min(lists.length - 1, Math.max(0, to));
  if (target === from) return true;
  lists.splice(target, 0, ...lists.splice(from, 1));
  return write(lists);
}

/** Moves a course by `delta` positions, clamped to the ends (no wrap-around). */
export function moveCourse(id, slug, delta) {
  return update(id, (list) => {
    const from = list.courses.indexOf(slug);
    if (from === -1) return list;
    const to = Math.min(list.courses.length - 1, Math.max(0, from + delta));
    if (to === from) return list;
    const courses = [...list.courses];
    courses.splice(to, 0, ...courses.splice(from, 1));
    return { ...list, courses };
  });
}

// ------------------------------------------------------------------ internals

function update(id, fn) {
  const lists = readLists();
  const i = lists.findIndex((l) => l.id === id);
  if (i === -1) return false;
  lists[i] = fn(lists[i]);
  return write(lists);
}

function write(lists) {
  try {
    storage.setItem(KEY, JSON.stringify({ v: SHAPE, lists }));
    return true;
  } catch {
    return false;
  }
}

function isList(value) {
  return !!value && typeof value.id === 'string' && !!value.id;
}

/** Tolerates anything hand-edited into the key: missing name, bad courses. */
function normalise(list) {
  return {
    id: list.id,
    name: cleanName(list.name),
    courses: dedupe(Array.isArray(list.courses) ? list.courses : []),
  };
}

function cleanName(name) {
  return String(name ?? '').trim().slice(0, NAME_MAX);
}

function dedupe(slugs) {
  return [...new Set(slugs.filter((s) => typeof s === 'string' && s))];
}

/** randomUUID needs a secure context; the fallback covers file:// browsing. */
function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `l-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
