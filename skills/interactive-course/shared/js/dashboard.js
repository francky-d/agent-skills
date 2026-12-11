/**
 * Controller for dashboard.html — everything that is the reader's own, in one
 * place: the courses they started, how far they are on each curated path, and
 * the lists they built.
 *
 * Strictly read-only. Editing a list happens on lists.html, and the "add to a
 * list" button on the cards is the only mutation reachable from here — so this
 * page never has to know how a list is edited.
 */

import { initSite } from './site.js';
import { t } from './i18n.js';
import { COURSES } from '../../site/courses.js';
import { LEARNING_PATHS } from '../../site/paths.js';
import { renderCourseCard, refreshCardsProgress } from './course-card.js';
import { buildPathCard, refreshPathCards, pathProgress } from './path-card.js';
import { finishedCount, inProgressCourses, courseStatus } from './course-progress.js';
import { listCardSpec } from './list-card.js';
import { readLists } from './custom-lists.js';

const lang = initSite();
const BY_SLUG = new Map(COURSES.map((c) => [c.slug, c]));

render();

// Finishing a chapter then hitting Back restores this page from the bfcache,
// so the module never re-runs — and here almost everything depends on progress.
window.addEventListener('pageshow', (e) => {
  if (e.persisted) render();
});

function render() {
  renderStats();
  renderResume();
  renderPaths();
  renderLists();
}

function renderStats() {
  const started = inProgressCourses(COURSES).length;
  const done = COURSES.filter((c) => courseStatus(c.slug, c.chapters) === 'done').length;
  // Capped per course so a stale key from a course that lost chapters cannot
  // inflate the total.
  const chapters = COURSES.reduce((sum, c) => sum + Math.min(finishedCount(c.slug), c.chapters), 0);

  setText('statStarted', started);
  setText('statDone', done);
  setText('statChapters', chapters);
  setText('statLists', readLists().length);
}

function renderResume() {
  const grid = document.getElementById('dashResumeGrid');
  const empty = document.getElementById('dashResumeEmpty');
  const started = inProgressCourses(COURSES);

  grid.replaceChildren(...started.map(({ course }) => renderCourseCard(course, lang)));
  grid.hidden = started.length === 0;
  empty.hidden = started.length > 0;
  refreshCardsProgress(grid);
}

function renderPaths() {
  const grid = document.getElementById('dashPathsGrid');
  const empty = document.getElementById('dashPathsEmpty');

  const started = LEARNING_PATHS
    .map((path) => ({ path, steps: path.courses.map((s) => BY_SLUG.get(s)).filter(Boolean) }))
    .map((entry) => ({ ...entry, progress: pathProgress(entry.steps) }))
    // Only what is actually under way. percent() returns 0 for a path with no
    // finished chapter and at least 1 as soon as there is one, so this reads
    // exactly as "at least one chapter done somewhere in the path".
    .filter(({ steps, progress }) => steps.length > 0 && progress.pct > 0)
    // Furthest along first — the dashboard is about momentum, not about the
    // catalogue's editorial order.
    .sort((a, b) => b.progress.pct - a.progress.pct);

  grid.replaceChildren(...started.map(({ path, steps }) => buildPathCard(path, steps, lang)));
  grid.hidden = started.length === 0;
  empty.hidden = started.length > 0;
  refreshPathCards(grid);
}

function renderLists() {
  const grid = document.getElementById('dashListsGrid');
  const empty = document.getElementById('dashListsEmpty');
  const lists = readLists();

  grid.replaceChildren(
    ...lists.map((list) => {
      const steps = list.courses.map((s) => BY_SLUG.get(s)).filter(Boolean);
      const card = buildPathCard(listCardSpec(list), steps, lang, {
        emptyLabel: t('lists_card_empty', 'No course in this list yet.'),
      });
      card.classList.add('list-card');
      return card;
    }),
  );
  grid.hidden = lists.length === 0;
  empty.hidden = lists.length > 0;
  refreshPathCards(grid);
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}
