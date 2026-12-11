/**
 * The card a course sequence is drawn as — shared by the curated learning paths
 * (site/paths.js) and by the reader's own lists
 * (shared/js/custom-lists.js), so a personal list reads exactly like a curated
 * path and gains the same progress treatment for free.
 *
 * Progress is recomputed by refreshPathCards(), which walks `.path-card`
 * elements already in the DOM rather than any in-memory model: whoever built
 * the card gets repainted without registering anything.
 */

import { t } from './i18n.js';
import { pickLang } from './lang.js';
import { courseStatus, finishedCount, percent } from './course-progress.js';

const CHECK_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
const ARROW_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

/**
 * @param spec  { id, icon, from, to, title, desc } — title/desc accept either a
 *              plain string or a { en, fr } object (see pickLang).
 * @param steps ordered COURSES entries
 * @param opts  actions     element inserted between the head and the progress row
 *              stepActions (course, index) => element appended to each step
 *              open        expand the step list on first paint
 *              emptyLabel  what the progress row reads when there is no step
 */
export function buildPathCard(spec, steps, lang, opts = {}) {
  const { actions = null, stepActions = null, open = false, emptyLabel = '' } = opts;

  const card = el('article', 'path-card');
  card.dataset.path = spec.id;
  if (emptyLabel) card.dataset.emptyLabel = emptyLabel;
  card.style.setProperty('--path-from', spec.from);
  card.style.setProperty('--path-to', spec.to);

  const head = el('div', 'path-head');
  const icon = el('div', 'path-icon');
  icon.innerHTML = spec.icon;
  icon.setAttribute('aria-hidden', 'true');
  const headText = el('div');
  const heading = el('h3', '', pickLang(spec.title, lang));
  const titleId = `path-title-${spec.id}`;
  heading.id = titleId;
  headText.appendChild(heading);
  const desc = pickLang(spec.desc, lang);
  if (desc) headText.appendChild(el('p', '', desc));
  head.append(icon, headText);

  const progress = el('div', 'path-progress');
  const line = el('div', 'path-progress-line');
  line.append(el('span', 'path-progress-text'), el('span', 'path-progress-pct'));
  const hours = steps.reduce((sum, c) => sum + (Number(c.hours) || 0), 0);
  const hoursLabel = el('span', 'path-hours', t('cat_paths_hours', '~{n} h total').replace('{n}', round1(hours)));
  hoursLabel.hidden = steps.length === 0;
  line.appendChild(hoursLabel);
  const bar = el('div', 'path-bar');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', '100');
  bar.setAttribute('aria-labelledby', titleId);
  bar.appendChild(el('div', 'path-bar-fill'));
  bar.hidden = steps.length === 0;
  progress.append(line, bar);

  card.append(head);
  if (actions) card.appendChild(actions);
  card.appendChild(progress);

  if (steps.length) {
    // Href and label are filled in by refreshPathCards(), which is the only
    // place that knows which step the reader is actually on.
    const cta = el('a', 'path-cta');
    cta.appendChild(el('span', 'path-cta-label'));
    cta.appendChild(svg(ARROW_SVG));
    card.appendChild(cta);

    const details = el('details', 'path-steps-wrap');
    details.open = open;
    details.appendChild(el('summary', '', t('cat_paths_toggle', 'View the {n} steps').replace('{n}', steps.length)));
    const list = el('ol', 'path-steps');
    steps.forEach((course, i) => list.appendChild(buildStep(course, i, lang, stepActions)));
    details.appendChild(list);
    card.appendChild(details);
  }

  return card;
}

/**
 * The same reading refreshPathCards() paints, computed from COURSES entries
 * instead of the DOM — for callers that need the number before rendering, such
 * as the dashboard ordering paths by how far along they are.
 */
export function pathProgress(steps) {
  let done = 0;
  let chaptersDone = 0;
  let chaptersTotal = 0;
  steps.forEach((course) => {
    chaptersTotal += course.chapters;
    chaptersDone += Math.min(finishedCount(course.slug), course.chapters);
    if (courseStatus(course.slug, course.chapters) === 'done') done++;
  });
  return { done, total: steps.length, pct: percent(chaptersDone, chaptersTotal) };
}

/** Recomputes every rendered card's completion state from localStorage. */
export function refreshPathCards(root = document) {
  root.querySelectorAll('.path-card').forEach((card) => {
    const stepEls = [...card.querySelectorAll('.path-step')];
    let done = 0;
    let chaptersDone = 0;
    let chaptersTotal = 0;

    stepEls.forEach((step, i) => {
      const chapters = Number(step.dataset.chapters);
      const status = courseStatus(step.dataset.slug, chapters);
      const finished = Math.min(finishedCount(step.dataset.slug), chapters);
      step.classList.toggle('is-done', status === 'done');
      step.classList.toggle('is-progress', status === 'in_progress');
      chaptersTotal += chapters;
      chaptersDone += finished;
      paintStepGauge(step, finished, chapters);
      const num = step.querySelector('.path-step-num');
      if (status === 'done') {
        num.innerHTML = CHECK_SVG;
        done++;
      } else {
        num.textContent = String(i + 1);
      }
    });

    const total = stepEls.length;
    const complete = total > 0 && done === total;
    card.classList.toggle('is-complete', complete);

    const label = card.querySelector('.path-progress-text');
    if (!total) {
      // An empty personal list: "0 of 0 courses completed" would be noise.
      label.textContent = card.dataset.emptyLabel || '';
    } else if (complete) {
      label.textContent = t('cat_paths_complete', 'Path completed');
    } else {
      label.textContent = t('cat_paths_progress', '{done} of {total} courses completed')
        .replace('{done}', done)
        .replace('{total}', total);
    }

    // Weighted by chapters, not by whole courses: six courses at 90 % should not
    // read the same as six untouched ones.
    const pct = percent(chaptersDone, chaptersTotal);
    const pctLabel = card.querySelector('.path-progress-pct');
    pctLabel.textContent = t('cat_percent', '{n}%').replace('{n}', pct);
    // Nothing to add next to "0 of 6" or "Path completed".
    pctLabel.hidden = complete || pct === 0;

    const bar = card.querySelector('.path-bar');
    bar.setAttribute('aria-valuenow', String(pct));
    card.querySelector('.path-bar-fill').style.width = `${pct}%`;

    paintCta(card, stepEls, chaptersDone);
  });
}

/**
 * Points the card's action at the step the reader should open next: the one
 * already under way if there is one, otherwise the first unfinished step in
 * sequence order. Everything finished — nothing left to open — hides it.
 */
function paintCta(card, stepEls, chaptersDone) {
  const cta = card.querySelector('.path-cta');
  if (!cta) return;

  const next =
    stepEls.find((s) => s.classList.contains('is-progress')) ||
    stepEls.find((s) => !s.classList.contains('is-done'));

  cta.hidden = !next;
  if (!next) return;

  cta.href = `courses/${next.dataset.slug}/`;
  cta.querySelector('.path-cta-label').textContent = chaptersDone > 0
    ? t('path_resume', 'Resume')
    : t('path_start', 'Start');
}

/** The course's own bar, under its meta line: chapters finished out of all. */
function paintStepGauge(step, finished, chapters) {
  const bar = step.querySelector('.path-step-bar');
  if (!bar) return;
  const pct = percent(finished, chapters);
  const detail = t('path_step_progress', '{done} of {total} chapters completed')
    .replace('{done}', finished)
    .replace('{total}', chapters);
  bar.setAttribute('aria-valuenow', String(pct));
  bar.setAttribute('aria-valuetext', detail);
  bar.parentElement.title = detail;
  step.querySelector('.path-step-bar-fill').style.width = `${pct}%`;
  step.querySelector('.path-step-pct').textContent = t('cat_percent', '{n}%').replace('{n}', pct);
}

function buildStep(course, i, lang, stepActions) {
  const li = el('li', 'path-step');
  li.dataset.slug = course.slug;
  li.dataset.chapters = String(course.chapters);
  li.appendChild(el('span', 'path-step-num', String(i + 1)));

  const body = el('div');
  const link = el('a', '', pickLang(course.title, lang));
  link.href = `courses/${course.slug}/`;
  body.appendChild(link);

  const meta = [
    t('meta_hours', '~{n} hours').replace('{n}', Number(course.hours).toLocaleString(lang)),
    t(`level_${course.level}`, course.level),
  ].join(' · ');
  body.appendChild(el('span', 'path-step-meta', meta));

  // Filled in by refreshPathCards(), like the card's own bar.
  const gauge = el('div', 'path-step-gauge');
  const bar = el('div', 'path-step-bar');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', '100');
  bar.setAttribute('aria-label', pickLang(course.title, lang));
  bar.appendChild(el('div', 'path-step-bar-fill'));
  gauge.append(bar, el('span', 'path-step-pct'));
  body.appendChild(gauge);

  li.appendChild(body);

  if (stepActions) {
    const extra = stepActions(course, i);
    if (extra) {
      li.classList.add('is-editable');
      li.appendChild(extra);
    }
  }

  return li;
}

function el(tag, className = '', textContent = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent) node.textContent = textContent;
  return node;
}

/** Only ever called with the trusted SVG constants above. */
function svg(markup) {
  const holder = document.createElement('span');
  holder.innerHTML = markup;
  return holder.firstElementChild;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}
