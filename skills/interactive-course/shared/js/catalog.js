/**
 * Controller for courses.html — the full course list.
 *
 * Cards are rendered from site/courses.js, then filtered client-side
 * by subject (drawer), topic (chips) and free text. The active filters live in
 * the URL (?subject=&topic=&q=) so the home page can deep-link into a subject
 * and so a filtered list stays shareable.
 */

import { initSite } from './site.js';
import { t } from './i18n.js';
import { COURSES, newestSlugs } from '../../site/courses.js';
import { renderCourseCard, refreshCardsProgress, searchHaystack } from './course-card.js';

const lang = initSite();
const newest = new Set(newestSlugs());

const grid = document.getElementById('cardsGrid');
const searchInput = document.getElementById('searchInput');
const emptyState = document.getElementById('emptyState');
const resultCount = document.getElementById('resultCount');
const chips = [...document.querySelectorAll('.chip')];
const subjectNav = document.getElementById('subjectNav');
const subjectButtons = [...subjectNav.querySelectorAll('.cat-nav-item')];

const entries = COURSES.map((course) => ({
  course,
  node: renderCourseCard(course, lang, { isNew: newest.has(course.slug) }),
  haystack: searchHaystack(course),
}));
grid.append(...entries.map((e) => e.node));

// Per-subject totals shown next to each drawer item
document.querySelectorAll('[data-subject-count]').forEach((el) => {
  const subject = el.dataset.subjectCount;
  el.textContent = subject === 'all'
    ? COURSES.length
    : COURSES.filter((c) => c.subject === subject).length;
});

// ---------------------------------------------------------------- filtering

const params = new URLSearchParams(location.search);
const known = (values, value) => (values.includes(value) ? value : 'all');

let activeSubject = known(subjectButtons.map((b) => b.dataset.subject), params.get('subject'));
let activeTopic = known(chips.map((c) => c.dataset.filter), params.get('topic'));
searchInput.value = params.get('q') || '';

function applyFilters({ pushUrl = true } = {}) {
  const q = searchInput.value.trim().toLowerCase();
  let visible = 0;

  entries.forEach(({ course, node, haystack }) => {
    const show =
      (activeSubject === 'all' || course.subject === activeSubject) &&
      (activeTopic === 'all' || course.topic === activeTopic) &&
      (!q || haystack.includes(q));
    node.hidden = !show;
    if (show) visible++;
  });

  emptyState.hidden = visible !== 0;
  resultCount.textContent = t(visible === 1 ? 'cat_results_one' : 'cat_results', '{n} courses').replace('{n}', visible);

  chips.forEach((c) => c.classList.toggle('active', c.dataset.filter === activeTopic));
  subjectButtons.forEach((b) => b.classList.toggle('active', b.dataset.subject === activeSubject));

  if (pushUrl) syncUrl(q);
}

/** Keeps the address bar in step with the filters, without touching ?lang. */
function syncUrl(q) {
  const url = new URL(location.href);
  const set = (key, value, fallback) => {
    if (value && value !== fallback) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  };
  set('subject', activeSubject, 'all');
  set('topic', activeTopic, 'all');
  set('q', q, '');
  history.replaceState(null, '', url);
}

searchInput.addEventListener('input', () => applyFilters());

chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    activeTopic = chip.dataset.filter;
    applyFilters();
  });
});

subjectButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeSubject = btn.dataset.subject;
    applyFilters();
    closeSidebar();
    // Wait for the drawer transition + scroll-lock release before scrolling
    requestAnimationFrame(() => setTimeout(scrollToGrid, 80));
  });
});

document.getElementById('clearFilters')?.addEventListener('click', () => {
  activeSubject = 'all';
  activeTopic = 'all';
  searchInput.value = '';
  applyFilters();
  searchInput.focus();
});

function scrollToGrid() {
  const anchor = document.querySelector('.filters');
  if (!anchor) return;
  const headerOffset = document.querySelector('header')?.offsetHeight || 0;
  window.scrollTo({ top: anchor.getBoundingClientRect().top + window.scrollY - headerOffset - 16, behavior: 'smooth' });
}

applyFilters({ pushUrl: false });

// Progress is written by the course pages; repaint when this one is restored
window.addEventListener('pageshow', (e) => {
  if (e.persisted) refreshCardsProgress();
});

// ------------------------------------------------------------ subject drawer

const sidebar = document.getElementById('catSidebar');
const sidebarToggle = document.getElementById('sidebarToggle');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');
const sidebarCloseBtn = document.getElementById('sidebarClose');

function closeSidebar() {
  sidebar.classList.remove('is-open');
  sidebarBackdrop.hidden = true;
  sidebarToggle.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}
function openSidebar() {
  sidebar.classList.add('is-open');
  sidebarBackdrop.hidden = false;
  sidebarToggle.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
}

sidebarToggle.addEventListener('click', () => {
  if (sidebar.classList.contains('is-open')) closeSidebar();
  else openSidebar();
});
sidebarBackdrop.addEventListener('click', closeSidebar);
sidebarCloseBtn?.addEventListener('click', closeSidebar);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sidebar.classList.contains('is-open')) closeSidebar();
});
