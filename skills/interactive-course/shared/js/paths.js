/**
 * Renders the curated learning paths (site/paths.js).
 *
 * Steps are looked up in site/courses.js — the same source the
 * catalogue renders from — so a path never restates a title, a level or a
 * duration. The card itself, and the progress painted on it, come from
 * shared/js/path-card.js, shared with the reader's own lists.
 */

import { LEARNING_PATHS } from '../../site/paths.js';
import { COURSES } from '../../site/courses.js';
import { buildPathCard } from './path-card.js';

const BY_SLUG = new Map(COURSES.map((c) => [c.slug, c]));

export function initPaths(lang) {
  const grid = document.getElementById('pathsGrid');
  if (!grid) return;

  LEARNING_PATHS.forEach((path) => {
    const steps = path.courses
      .map((slug) => BY_SLUG.get(slug))
      .filter((course, i) => {
        if (!course) console.warn(`[paths] "${path.id}": unknown course "${path.courses[i]}"`);
        return !!course;
      });
    if (!steps.length) return;
    grid.appendChild(buildPathCard(path, steps, lang));
  });
}
