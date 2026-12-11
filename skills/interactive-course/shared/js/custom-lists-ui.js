/**
 * "My lists" on lists.html — the reader builds their own course sequences.
 *
 * The card is the same one the curated paths use (shared/js/path-card.js), so a
 * personal list gets the same chapter-weighted progress and the same step
 * states without a second implementation. What is added here is editing:
 * create, rename, delete, pick courses, reorder them, remove them, and move the
 * lists themselves (drag a card, or its grip and the arrow keys).
 *
 * Every mutation goes through shared/js/custom-lists.js and is followed by a
 * full re-render of the grid. With at most a few dozen courses per list this
 * costs nothing and removes any chance of the DOM drifting from storage; the
 * only thing carried across a re-render is keyboard focus. One exception: a
 * card dropped by pointer is already where storage now says it is, so the
 * grid is left alone rather than rebuilt under the reader's hand.
 */

import { t } from './i18n.js';
import { pickLang } from './lang.js';
import { COURSES } from '../../site/courses.js';
import { buildPathCard, refreshPathCards } from './path-card.js';
import { searchHaystack } from './course-card.js';
import { listCardSpec } from './list-card.js';
import { makeSortable } from './sortable-grid.js';
import * as store from './custom-lists.js';

const ICON_PLUS =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>';
const ICON_PENCIL =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
const ICON_TRASH =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';
const ICON_UP =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>';
const ICON_DOWN =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
const ICON_GRIP =
  '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
const ICON_CLOSE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

const BY_SLUG = new Map(COURSES.map((c) => [c.slug, c]));

let lang = 'en';
let grid;
let emptyState;
let live;

export function initCustomLists(activeLang) {
  grid = document.getElementById('listsGrid');
  if (!grid) return;
  lang = activeLang;
  emptyState = document.getElementById('listsEmpty');

  document.getElementById('listCreate')?.addEventListener('click', createList);
  document.getElementById('listCreateEmpty')?.addEventListener('click', createList);

  // Where a move is read out: a dragged card gives no other cue to a screen reader.
  live = el('p', 'lists-live');
  live.setAttribute('aria-live', 'polite');
  grid.after(live);

  makeSortable(grid, {
    handle: '.list-grip, .path-head',
    // The ghost only needs to say which list it is; a dozen steps would hide the grid.
    ghostOmit: '.path-steps-wrap',
    onDrop: (card, to) => {
      if (!store.moveList(card.dataset.list, to)) {
        render(); // storage refused the write: show what is actually saved
        return;
      }
      announceMove(card.dataset.list);
    },
  });

  render();
}

/** Rebuilds the whole grid from storage, then restores focus if asked to. */
function render(focusSelector) {
  const lists = store.readLists();
  const sortable = lists.length > 1;
  // Each card scrolls its own steps; a rebuild would send them all back to
  // the top, and moving the seventh course up would lose it from view.
  const scrolled = new Map(
    [...grid.querySelectorAll('.list-card')].map((c) => [c.dataset.list, c.querySelector('.path-steps')?.scrollTop || 0]),
  );
  grid.classList.toggle('is-sortable', sortable);
  grid.replaceChildren(...lists.map((list) => buildListCard(list, sortable)));
  if (emptyState) emptyState.hidden = lists.length > 0;
  refreshPathCards(grid);
  grid.querySelectorAll('.list-card').forEach((card) => {
    const steps = card.querySelector('.path-steps');
    if (steps) steps.scrollTop = scrolled.get(card.dataset.list) || 0;
  });

  if (!focusSelector) return;
  const target = grid.querySelector(focusSelector);
  if (target && !target.disabled) {
    target.focus();
    return;
  }
  // Reaching an end disables the button that was just clicked; hand focus to
  // its twin rather than dropping it back to the top of the document.
  const twin = focusSelector.includes('"up"')
    ? focusSelector.replace('"up"', '"down"')
    : focusSelector.replace('"down"', '"up"');
  grid.querySelector(twin)?.focus();
}

function buildListCard(list, sortable) {
  const steps = list.courses
    .map((slug) => BY_SLUG.get(slug))
    .filter((course, i) => {
      if (!course) console.warn(`[lists] "${list.name}": unknown course "${list.courses[i]}"`);
      return !!course;
    });

  const card = buildPathCard(
    listCardSpec(list),
    steps,
    lang,
    {
      open: true,
      emptyLabel: t('lists_card_empty', 'No course in this list yet.'),
      actions: buildActions(list),
      stepActions: (course, i) => buildStepActions(list, course, i, steps.length),
    },
  );
  card.classList.add('list-card');
  card.classList.toggle('is-empty', steps.length === 0);
  card.dataset.list = list.id;
  // Cards share one height; an empty one turns its spare room into the way in.
  if (!steps.length) {
    card.appendChild(textBtn(ICON_PLUS, t('lists_add_courses', 'Add courses'), 'list-empty-slot', () => openPicker(list)));
  }
  if (sortable) card.querySelector('.path-head').appendChild(buildGrip(list));
  // Titles are cut at two lines so four steps always fit; the tooltip keeps the rest.
  card.querySelectorAll('.path-step a').forEach((a) => {
    a.title = a.textContent;
  });
  return card;
}

/**
 * The keyboard way to move a list, and the touch one: on a phone the rest of
 * the head scrolls the page as usual, only the grip starts a drag.
 */
function buildGrip(list) {
  const grip = el('button', 'list-grip');
  grip.type = 'button';
  grip.dataset.act = 'grip';
  grip.setAttribute('aria-label', t('lists_drag', 'Move the list "{name}"').replace('{name}', list.name));
  grip.title = t('lists_drag_hint', 'Drag to reorder, or use the arrow keys');
  grip.appendChild(svg(ICON_GRIP));
  grip.addEventListener('keydown', (e) => {
    // Read from the DOM, not captured at build time: a pointer drop moves cards
    // without rebuilding them.
    const cards = [...grid.children];
    const from = cards.indexOf(grip.closest('.list-card'));
    const to = {
      ArrowLeft: from - 1,
      ArrowUp: from - 1,
      ArrowRight: from + 1,
      ArrowDown: from + 1,
      Home: 0,
      End: cards.length - 1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault(); // arrows would otherwise scroll the page
    if (to < 0 || to >= cards.length || to === from) return;
    store.moveList(list.id, to);
    render(`[data-list="${list.id}"] [data-act="grip"]`);
    announceMove(list.id);
  });
  return grip;
}

function announceMove(id) {
  const lists = store.readLists();
  const i = lists.findIndex((l) => l.id === id);
  if (i === -1) return;
  const message = t('lists_moved', '"{name}" is now at position {n} of {total}.')
    .replace('{name}', lists[i].name)
    .replace('{n}', i + 1)
    .replace('{total}', lists.length);
  // Emptied first, so the same sentence twice in a row is still read out.
  live.textContent = '';
  setTimeout(() => {
    live.textContent = message;
  }, 50);
}

/**
 * Only the primary action carries its label. Rename and delete are icon-only so
 * the row cannot wrap: a 340 px card has no space for three French labels, and
 * a second line here pushes the progress bar out of alignment across the grid.
 */
function buildActions(list) {
  const wrap = el('div', 'path-actions');
  const rename = textBtn(ICON_PENCIL, '', 'path-action is-icon', () => renameList(list));
  labelled(rename, t('lists_rename', 'Rename'));
  const remove = textBtn(ICON_TRASH, '', 'path-action is-icon is-danger', () => deleteList(list));
  labelled(remove, t('lists_delete', 'Delete'));

  wrap.append(
    textBtn(ICON_PLUS, t('lists_add_courses', 'Add courses'), 'path-action is-primary', () => openPicker(list)),
    rename,
    remove,
  );
  return wrap;
}

function labelled(btn, label) {
  btn.setAttribute('aria-label', label);
  btn.title = label;
}

function buildStepActions(list, course, i, total) {
  const wrap = el('div', 'path-step-actions');

  const up = iconBtn(ICON_UP, t('lists_move_up', 'Move up'), () => {
    store.moveCourse(list.id, course.slug, -1);
    render(focusSelector(list.id, course.slug, 'up'));
  });
  up.dataset.act = 'up';
  up.disabled = i === 0;

  const down = iconBtn(ICON_DOWN, t('lists_move_down', 'Move down'), () => {
    store.moveCourse(list.id, course.slug, 1);
    render(focusSelector(list.id, course.slug, 'down'));
  });
  down.dataset.act = 'down';
  down.disabled = i === total - 1;

  const remove = iconBtn(ICON_CLOSE, t('lists_remove_course', 'Remove from the list'), () => {
    store.removeCourse(list.id, course.slug);
    render();
  });
  remove.dataset.act = 'remove';
  remove.classList.add('is-danger');

  wrap.append(up, down, remove);
  return wrap;
}

/** The same button on the same step after the grid has been rebuilt. */
function focusSelector(listId, slug, act) {
  return `[data-list="${listId}"] .path-step[data-slug="${slug}"] [data-act="${act}"]`;
}

// ------------------------------------------------------------------- commands

async function createList() {
  const name = await askName(t('lists_name_create_title', 'New list'), '');
  if (name === null) return;
  const list = store.createList(name || t('lists_default_name', 'My list'));
  render();
  // Straight on to the courses: an empty list is not what the reader came for.
  openPicker(store.getList(list.id) || list);
}

async function renameList(list) {
  const name = await askName(t('lists_name_rename_title', 'Rename the list'), list.name);
  if (name === null) return;
  store.renameList(list.id, name || t('lists_default_name', 'My list'));
  render();
}

function deleteList(list) {
  const message = t('lists_delete_confirm', 'Delete the list "{name}"?').replace('{name}', list.name);
  if (!window.confirm(message)) return;
  store.deleteList(list.id);
  render();
  document.getElementById('listCreate')?.focus();
}

// -------------------------------------------------------------- name dialogue

let nameModal;

function askName(title, value) {
  const dlg = nameModal || (nameModal = buildNameModal());
  dlg.querySelector('.modal-title').textContent = title;
  const input = dlg.querySelector('.modal-input');
  input.value = value;

  return new Promise((resolve) => {
    dlg.addEventListener(
      'close',
      () => resolve(dlg.returnValue === 'ok' ? input.value.trim() : null),
      { once: true },
    );
    openModal(dlg);
    input.select();
  });
}

function buildNameModal() {
  const dlg = el('dialog', 'modal modal-name');
  // method="dialog" makes Enter submit and sets returnValue from the submitter,
  // so the keyboard path needs no extra handler. Cancel is deliberately NOT a
  // submit button, or Enter would pick it as the form's default.
  const form = el('form', 'modal-body');
  form.method = 'dialog';

  const input = el('input', 'modal-input');
  input.type = 'text';
  input.id = 'listNameInput';
  input.maxLength = 60;
  input.autocomplete = 'off';
  input.placeholder = t('lists_name_placeholder', 'e.g. Before my next interview');

  const label = el('label', 'modal-label', t('lists_name_label', 'List name'));
  label.htmlFor = input.id;

  const cancel = textBtn('', t('lists_cancel', 'Cancel'), 'modal-btn', () => dlg.close('cancel'));
  const save = textBtn('', t('lists_save', 'Save'), 'modal-btn is-primary');
  save.type = 'submit';
  save.value = 'ok';

  const actions = el('div', 'modal-actions');
  actions.append(cancel, save);
  form.append(el('h2', 'modal-title'), label, input, actions);
  dlg.appendChild(form);
  wireModal(dlg);
  return dlg;
}

// ------------------------------------------------------------- course picker

let pickerModal;
let pickerRows = [];
let pickerTarget = null;

function openPicker(list) {
  const dlg = pickerModal || (pickerModal = buildPickerModal());
  pickerTarget = { id: list.id, order: list.courses };

  dlg.querySelector('.modal-title').textContent = t('lists_picker_title', 'Courses in "{name}"')
    .replace('{name}', list.name);

  const selected = new Set(list.courses);
  pickerRows.forEach((row) => {
    row.checkbox.checked = selected.has(row.slug);
  });

  const search = dlg.querySelector('.picker-search');
  search.value = '';
  filterPicker('');
  updatePickerCount();
  openModal(dlg);
  search.focus();
}

function buildPickerModal() {
  const dlg = el('dialog', 'modal modal-picker');
  const body = el('div', 'modal-body');

  const search = el('input', 'modal-input picker-search');
  search.type = 'search';
  search.placeholder = t('lists_picker_search', 'Search a course…');
  search.setAttribute('aria-label', t('lists_picker_search', 'Search a course…'));
  search.addEventListener('input', () => filterPicker(search.value.trim().toLowerCase()));

  const list = el('ul', 'picker-list');
  pickerRows = COURSES.map((course) => {
    const row = buildPickerRow(course);
    list.appendChild(row.node);
    return row;
  });

  const none = el('p', 'picker-none', t('lists_picker_empty', 'No course matches.'));
  none.hidden = true;

  const count = el('span', 'picker-count');
  const cancel = textBtn('', t('lists_cancel', 'Cancel'), 'modal-btn', () => dlg.close('cancel'));
  const save = textBtn('', t('lists_save', 'Save'), 'modal-btn is-primary', savePicker);

  const actions = el('div', 'modal-actions');
  actions.append(count, cancel, save);

  body.append(el('h2', 'modal-title'), el('p', 'modal-lede', t('lists_picker_lede', '')), search, list, none, actions);
  dlg.appendChild(body);
  wireModal(dlg);
  return dlg;
}

function buildPickerRow(course) {
  const node = el('li', 'picker-row');
  const label = el('label');

  const checkbox = el('input');
  checkbox.type = 'checkbox';
  checkbox.value = course.slug;
  checkbox.addEventListener('change', updatePickerCount);

  const icon = el('span', 'picker-icon');
  icon.innerHTML = course.icon;
  icon.setAttribute('aria-hidden', 'true');
  icon.style.setProperty('--card-from', course.from);
  icon.style.setProperty('--card-to', course.to);

  const text = el('span', 'picker-text');
  text.append(
    el('span', 'picker-name', pickLang(course.title, lang)),
    el(
      'span',
      'picker-meta',
      [
        t('meta_hours', '~{n} hours').replace('{n}', Number(course.hours).toLocaleString(lang)),
        t('meta_chapters', '{n} chapters').replace('{n}', course.chapters),
        t(`level_${course.level}`, course.level),
      ].join(' · '),
    ),
  );

  label.append(checkbox, icon, text);
  node.appendChild(label);
  return { slug: course.slug, node, checkbox, haystack: searchHaystack(course) };
}

function filterPicker(query) {
  let visible = 0;
  pickerRows.forEach((row) => {
    const show = !query || row.haystack.includes(query);
    row.node.hidden = !show;
    if (show) visible++;
  });
  pickerModal.querySelector('.picker-none').hidden = visible !== 0;
}

function updatePickerCount() {
  const n = pickerRows.filter((row) => row.checkbox.checked).length;
  pickerModal.querySelector('.picker-count').textContent = t(
    n === 1 ? 'lists_picker_selected_one' : 'lists_picker_selected',
    '{n} selected',
  ).replace('{n}', n);
}

function savePicker() {
  const checked = pickerRows.filter((row) => row.checkbox.checked).map((row) => row.slug);
  const checkedSet = new Set(checked);
  // The order the reader arranged is authoritative for what they keep; anything
  // newly ticked lands after it, in catalogue order. A slug that no longer maps
  // to a course is dropped here — it is not on screen, so keeping it would mean
  // a list whose contents the reader cannot see or edit.
  const kept = pickerTarget.order.filter((slug) => checkedSet.has(slug));
  const added = checked.filter((slug) => !pickerTarget.order.includes(slug));

  store.setCourses(pickerTarget.id, [...kept, ...added]);
  pickerModal.close('ok');
  render();
}

// ------------------------------------------------------------------- plumbing

function wireModal(dlg) {
  // With padding on .modal-body rather than the dialog, a click reported on the
  // dialog itself can only have landed on the backdrop.
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close('cancel');
  });
  dlg.addEventListener('close', () => {
    document.body.style.overflow = '';
  });
  document.body.appendChild(dlg);
}

function openModal(dlg) {
  dlg.returnValue = '';
  document.body.style.overflow = 'hidden';
  dlg.showModal();
}

function textBtn(icon, label, className, onClick) {
  const btn = el('button', className);
  btn.type = 'button';
  if (icon) btn.appendChild(svg(icon));
  if (label) btn.appendChild(el('span', '', label));
  if (onClick) btn.addEventListener('click', onClick);
  return btn;
}

function iconBtn(icon, label, onClick) {
  const btn = el('button', 'path-step-action');
  btn.type = 'button';
  btn.setAttribute('aria-label', label);
  btn.title = label;
  btn.appendChild(svg(icon));
  btn.addEventListener('click', onClick);
  return btn;
}

function el(tag, className = '', textContent = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent) node.textContent = textContent;
  return node;
}

/** Only ever called with the trusted SVG constants above and course.icon. */
function svg(markup) {
  const holder = document.createElement('span');
  holder.innerHTML = markup;
  return holder.firstElementChild;
}
