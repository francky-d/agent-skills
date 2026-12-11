/**
 * Controller for index.html — the home page.
 *
 * The home page carries no course list: it shows the platform's figures, the
 * courses in progress and the subject entry points. The full catalogue lives
 * on courses.html, the learning paths on paths.html.
 */

import { initSite } from './site.js';
import { t } from './i18n.js';
import { COURSES, newestSlugs } from '../../site/courses.js';
import { renderCourseCard, refreshCardsProgress } from './course-card.js';
import { inProgressCourses } from './course-progress.js';

const RESUME_MAX = 3;
const LATEST_MAX = 4;

const lang = initSite();

// ------------------------------------------------------------------ figures

const totals = COURSES.reduce(
  (acc, c) => ({ hours: acc.hours + c.hours, chapters: acc.chapters + c.chapters }),
  { hours: 0, chapters: 0 },
);

setText('totalCount', COURSES.length);
setText('totalHours', totals.hours);
setText('totalChapters', totals.chapters);
setText('heroCount', t(COURSES.length === 1 ? 'cat_hero_badge_one' : 'cat_hero_badge').replace('{count}', COURSES.length));

document.querySelectorAll('[data-subject-count]').forEach((el) => {
  const subject = el.dataset.subjectCount;
  const count = subject === 'all' ? COURSES.length : COURSES.filter((c) => c.subject === subject).length;
  el.textContent = t(count === 1 ? 'cat_results_one' : 'cat_results', '{n} courses').replace('{n}', count);
});

const newest = newestSlugs(LATEST_MAX);

// ------------------------------------------------------------------- resume

/** Renders (or hides) the "pick up where you left off" strip. */
function renderResume() {
  const section = document.getElementById('resume');
  const grid = document.getElementById('resumeGrid');
  if (!section || !grid) return;

  const started = inProgressCourses(COURSES).slice(0, RESUME_MAX);
  section.hidden = started.length === 0;
  grid.replaceChildren(
    ...started.map(({ course }) => renderCourseCard(course, lang, { isNew: newest.includes(course.slug) })),
  );
}

renderResume();

// ---------------------------------------------------------------- newcomers

const latestGrid = document.getElementById('latestGrid');
if (latestGrid) {
  latestGrid.append(
    ...newest.map((slug) => renderCourseCard(COURSES.find((c) => c.slug === slug), lang, { isNew: true })),
  );
}

// Finishing a chapter then hitting Back restores this page from the bfcache,
// so the module never re-runs — repaint what depends on progress.
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  renderResume();
  refreshCardsProgress();
});

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}
