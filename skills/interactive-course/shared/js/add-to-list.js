/**
 * "Add this course to a list" — one dialog, offered from two very different
 * places: the catalogue cards and the course reader's sidebar.
 *
 * It therefore depends on nothing either side owns: no courses-data, no
 * catalogue DOM, no reader engine. The caller passes a slug and a title, and
 * gets back whether anything changed.
 *
 * Styling lives in shared/css/components/lists.css, imported by both stacks.
 */

import { t } from './i18n.js';
import * as store from './custom-lists.js';

export const BOOKMARK_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';

let modal = null;
let target = null;

/** Resolves to true when the course's memberships changed. */
export function openAddToList(slug, title) {
  const dlg = modal || (modal = buildModal());
  target = { slug, before: store.listsWithCourse(slug).join('|') };

  dlg.querySelector('.modal-lede').textContent = title;
  renderRows(dlg, slug);
  const input = dlg.querySelector('.atl-new .modal-input');
  input.value = '';

  return new Promise((resolve) => {
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'), { once: true });
    document.body.style.overflow = 'hidden';
    dlg.returnValue = '';
    dlg.showModal();
    (dlg.querySelector('.atl-row input') || input).focus();
  });
}

/**
 * Wires a trigger button: opens the dialog, then repaints every save button on
 * the page — the same course can appear more than once (catalogue + resume).
 */
export function attachSaveButton(btn, slug, title) {
  btn.addEventListener('click', async (e) => {
    // On a catalogue card the button sits inside a clickable area.
    e.preventDefault();
    e.stopPropagation();
    if (await openAddToList(slug, title)) refreshSaveButtons();
    else paintSaveButton(btn);
  });
  paintSaveButton(btn);
}

export function refreshSaveButtons(root = document) {
  root.querySelectorAll('.save-btn[data-slug]').forEach(paintSaveButton);
}

function paintSaveButton(btn) {
  const saved = store.isSaved(btn.dataset.slug);
  btn.classList.toggle('is-saved', saved);
  const label = saved ? t('atl_saved', 'In one of your lists') : t('atl_button', 'Add to a list');
  btn.setAttribute('aria-label', label);
  btn.title = label;
}

// ------------------------------------------------------------------- dialogue

function buildModal() {
  const dlg = el('dialog', 'modal modal-atl');
  const body = el('div', 'modal-body');

  const rows = el('ul', 'atl-list');
  const empty = el('p', 'atl-empty', t('atl_none', 'You have no list yet. Name one below to start.'));

  const input = el('input', 'modal-input');
  input.type = 'text';
  input.id = 'atlNewName';
  input.maxLength = 60;
  input.autocomplete = 'off';
  input.placeholder = t('lists_name_placeholder', 'e.g. Before my next interview');
  const label = el('label', 'modal-label', t('atl_new_label', 'Or create a new list'));
  label.htmlFor = input.id;
  const newWrap = el('div', 'atl-new');
  newWrap.append(label, input);

  const cancel = el('button', 'modal-btn', t('lists_cancel', 'Cancel'));
  cancel.type = 'button';
  cancel.addEventListener('click', () => dlg.close('cancel'));
  const save = el('button', 'modal-btn is-primary', t('lists_save', 'Save'));
  save.type = 'button';
  save.addEventListener('click', () => commit(dlg));

  const actions = el('div', 'modal-actions');
  actions.append(cancel, save);

  body.append(el('h2', 'modal-title', t('atl_title', 'Add to a list')), el('p', 'modal-lede'), rows, empty, newWrap, actions);
  dlg.appendChild(body);

  // Enter anywhere in the dialog saves, as it would in a form.
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      commit(dlg);
    }
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close('cancel');
  });
  dlg.addEventListener('close', () => {
    document.body.style.overflow = '';
  });

  document.body.appendChild(dlg);
  return dlg;
}

function renderRows(dlg, slug) {
  const lists = store.readLists();
  const inLists = new Set(store.listsWithCourse(slug));

  dlg.querySelector('.atl-list').replaceChildren(
    ...lists.map((list) => {
      const row = el('li', 'atl-row');
      const label = el('label');
      const box = el('input');
      box.type = 'checkbox';
      box.value = list.id;
      box.checked = inLists.has(list.id);
      label.append(
        box,
        el('span', 'atl-name', list.name),
        el(
          'span',
          'atl-count',
          t(list.courses.length === 1 ? 'cat_results_one' : 'cat_results', '{n} courses')
            .replace('{n}', list.courses.length),
        ),
      );
      row.appendChild(label);
      return row;
    }),
  );
  dlg.querySelector('.atl-empty').hidden = lists.length > 0;
}

function commit(dlg) {
  const checked = [...dlg.querySelectorAll('.atl-row input:checked')].map((b) => b.value);
  store.setMembership(target.slug, checked);

  const name = dlg.querySelector('.atl-new .modal-input').value.trim();
  if (name) {
    const list = store.createList(name);
    store.setCourses(list.id, [target.slug]);
  }

  const changed = name !== '' || store.listsWithCourse(target.slug).join('|') !== target.before;
  dlg.close(changed ? 'ok' : 'cancel');
}

function el(tag, className = '', textContent = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent) node.textContent = textContent;
  return node;
}
