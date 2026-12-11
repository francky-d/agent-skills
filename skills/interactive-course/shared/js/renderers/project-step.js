import { t } from '../i18n.js';
import { setInline } from './inline.js';

/**
 * The "project step" block — what the chapter adds to the running project.
 *
 * It replaces the generic "concrete" slot of the chapter architecture when the
 * chapter advances the running project, and it always declares where the reader
 * arrives from (`startsFrom`) so a chapter still reads on its own.
 *
 * Optional endpoints may be checked against the consumer's own contract by
 * a site-specific validator. No particular project or API is required.
 *
 * Block shape:
 *   { type: 'project-step',
 *     milestone: 'M2',                        // M0…M6, M7, or an O-* option id
 *     title: 'Lock writing to its author',
 *     startsFrom: 'M1 done: posts readable',  // optional but recommended
 *     goal: 'Only the author may edit…',      // optional, one sentence
 *     tasks: ['Add a custom User model', …],  // what the reader builds
 *     endpoints: ['POST /v1/auth/login', …],  // optional, contract-checked
 *     doneWhen: ['Editing another post → 403'],
 *     checkpoint: 'git checkout m2' }         // optional resume point
 */
export default function renderProjectStep(block) {
  const wrap = document.createElement('section');
  wrap.className = 'project-step';
  wrap.setAttribute('aria-label', block.title || t('project_step'));

  const header = document.createElement('div');
  header.className = 'project-step-header';

  const label = document.createElement('span');
  label.className = 'project-step-label';
  label.textContent = `🧩 ${t('project_step')}`;
  header.appendChild(label);

  if (block.milestone) {
    const badge = document.createElement('span');
    badge.className = 'project-step-milestone';
    badge.textContent = block.milestone;
    header.appendChild(badge);
  }
  wrap.appendChild(header);

  const body = document.createElement('div');
  body.className = 'project-step-body';

  if (block.title) {
    const h = document.createElement('p');
    h.className = 'project-step-title';
    setInline(h, block.title);
    body.appendChild(h);
  }

  if (block.startsFrom) {
    const row = document.createElement('p');
    row.className = 'project-step-starts';
    const key = document.createElement('span');
    key.className = 'project-step-starts-label';
    key.textContent = t('project_step_starts');
    const value = document.createElement('span');
    setInline(value, block.startsFrom);
    row.append(key, value);
    body.appendChild(row);
  }

  if (block.goal) {
    const p = document.createElement('p');
    p.className = 'project-step-goal';
    setInline(p, block.goal);
    body.appendChild(p);
  }

  const section = (labelKey, items, className, ordered) => {
    if (!Array.isArray(items) || !items.length) return;
    const holder = document.createElement('div');
    holder.className = className;

    const key = document.createElement('div');
    key.className = `${className}-label`;
    key.textContent = t(labelKey);
    holder.appendChild(key);

    const list = document.createElement(ordered ? 'ol' : 'ul');
    items.forEach((item) => {
      const li = document.createElement('li');
      setInline(li, item);
      list.appendChild(li);
    });
    holder.appendChild(list);
    body.appendChild(holder);
  };

  section('project_step_tasks', block.tasks, 'project-step-tasks', true);

  if (Array.isArray(block.endpoints) && block.endpoints.length) {
    const holder = document.createElement('div');
    holder.className = 'project-step-endpoints';

    const key = document.createElement('div');
    key.className = 'project-step-endpoints-label';
    key.textContent = t('project_step_endpoints');
    holder.appendChild(key);

    const list = document.createElement('ul');
    block.endpoints.forEach((item) => {
      const li = document.createElement('li');
      const code = document.createElement('code');
      code.textContent = item;
      li.appendChild(code);
      list.appendChild(li);
    });
    holder.appendChild(list);
    body.appendChild(holder);
  }

  section('project_step_done', block.doneWhen, 'project-step-done', false);

  if (block.checkpoint) {
    const row = document.createElement('p');
    row.className = 'project-step-checkpoint';
    const key = document.createElement('span');
    key.className = 'project-step-checkpoint-label';
    key.textContent = t('project_step_checkpoint');
    const code = document.createElement('code');
    code.textContent = block.checkpoint;
    row.append(key, code);
    body.appendChild(row);
  }

  wrap.appendChild(body);
  return wrap;
}
