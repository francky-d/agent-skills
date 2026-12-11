/**
 * Builds a catalogue card from a COURSES entry (site/courses.js).
 *
 * The same card is used by the course list, the home page's "resume" strip and
 * the dashboard, so completion state lives here too: a started course shows a
 * progress bar, a finished one is flagged on the card itself.
 *
 * The card is returned wrapped in a `.card-slot`. The card itself is a single
 * <a>, and "save to a list" has to be a real <button> — interactive content
 * cannot be nested inside a link — so the button is a sibling laid over the
 * card, and the hover lift moves to the wrapper so the two rise together.
 */

import { t } from './i18n.js';
import { pickLang } from './lang.js';
import { courseStatus, finishedCount, percent } from './course-progress.js';
import { attachSaveButton, BOOKMARK_SVG } from './add-to-list.js';

const ICON_CLOCK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
const ICON_BOOK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';
const ICON_ARROW =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
const ICON_CHECK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

export function renderCourseCard(course, lang, { isNew = false } = {}) {
  const card = document.createElement('a');
  card.className = 'card';
  card.href = `courses/${course.slug}/`;
  card.dataset.slug = course.slug;
  card.dataset.subject = course.subject;
  card.dataset.topic = course.topic;
  card.dataset.chapters = String(course.chapters);
  card.style.setProperty('--card-from', course.from);
  card.style.setProperty('--card-to', course.to);

  const header = el('div', 'card-header');
  const badges = el('div', 'card-badges');
  if (isNew) badges.appendChild(el('span', 'card-flag', t('cat_card_new', 'New')));
  badges.appendChild(el('span', 'card-level', t(`level_${course.level}`, course.level)));
  header.append(html('div', 'card-icon', course.icon), badges);

  const body = el('div', 'card-body');
  body.append(el('h3', '', pickLang(course.title, lang)), el('p', 'card-desc', pickLang(course.desc, lang)));

  const meta = el('div', 'card-meta');
  meta.append(
    metaItem(ICON_CLOCK, t('meta_hours', '~{n} hours').replace('{n}', Number(course.hours).toLocaleString(lang))),
    metaItem(ICON_BOOK, t('meta_chapters', '{n} chapters').replace('{n}', course.chapters)),
  );
  body.appendChild(meta);

  const tags = el('div', 'card-tags');
  course.tags.forEach((label) => tags.appendChild(el('span', 'tag', label)));
  body.appendChild(tags);

  const progress = el('div', 'card-progress');
  progress.hidden = true;
  const line = el('div', 'card-progress-line');
  line.append(el('span', 'card-progress-text'), el('span', 'card-progress-pct'));
  const bar = el('div', 'card-progress-bar');
  bar.appendChild(el('i'));
  progress.append(line, bar);
  body.appendChild(progress);

  const cta = el('span', 'card-cta');
  cta.append(el('span', '', t('cta_start', 'Start course')), svg(ICON_ARROW));
  body.appendChild(cta);

  card.append(header, body);
  paintProgress(card, course.chapters);

  const slot = el('div', 'card-slot');
  slot.append(card, saveButton(course, lang));
  return slot;
}

function saveButton(course, lang) {
  const btn = el('button', 'save-btn card-save');
  btn.type = 'button';
  btn.dataset.slug = course.slug;
  btn.appendChild(svg(BOOKMARK_SVG));
  attachSaveButton(btn, course.slug, pickLang(course.title, lang));
  return btn;
}

/** Repaints every rendered card from localStorage (cheap, no re-render). */
export function refreshCardsProgress(root = document) {
  root.querySelectorAll('.card[data-slug]').forEach((card) => {
    paintProgress(card, Number(card.dataset.chapters));
  });
}

function paintProgress(card, chapters) {
  const slug = card.dataset.slug;
  const status = courseStatus(slug, chapters);
  const done = finishedCount(slug);

  card.classList.toggle('is-done', status === 'done');
  card.classList.toggle('is-started', status === 'in_progress');

  const level = card.querySelector('.card-level');
  if (level) {
    level.classList.toggle('is-done', status === 'done');
    if (status === 'done') {
      level.replaceChildren(svg(ICON_CHECK), document.createTextNode(t('cat_card_done', 'Completed')));
    }
  }

  const progress = card.querySelector('.card-progress');
  if (!progress) return;
  progress.hidden = status !== 'in_progress';
  if (status !== 'in_progress') return;

  const pct = percent(done, chapters);
  progress.querySelector('i').style.width = `${pct}%`;
  progress.querySelector('.card-progress-text').textContent = t('cat_card_progress', '{done}/{total} chapters')
    .replace('{done}', done)
    .replace('{total}', chapters);
  progress.querySelector('.card-progress-pct').textContent = t('cat_percent', '{n}%').replace('{n}', pct);
}

/** Lowercased text a search query is matched against — both languages. */
export function searchHaystack(course) {
  return [
    course.slug,
    course.title.en,
    course.title.fr,
    course.desc.en,
    course.desc.fr,
    course.tags.join(' '),
    course.keywords,
  ]
    .join(' ')
    .toLowerCase();
}

function metaItem(icon, label) {
  const span = document.createElement('span');
  span.append(svg(icon), el('span', '', label));
  return span;
}

function el(tag, className = '', textContent = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent) node.textContent = textContent;
  return node;
}

/** Only ever called with the trusted SVG constants above and course.icon. */
function html(tag, className, markup) {
  const node = el(tag, className);
  node.innerHTML = markup;
  return node;
}

function svg(markup) {
  const holder = document.createElement('span');
  holder.className = 'icon';
  holder.innerHTML = markup;
  return holder.firstElementChild;
}
