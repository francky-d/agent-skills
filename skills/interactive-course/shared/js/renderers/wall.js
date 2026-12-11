import { t } from '../i18n.js';
import { setInline } from './inline.js';

/**
 * The "wall" block — what makes a chapter Just In Time.
 *
 * It opens a chapter by showing a concrete defect in the running project, so the
 * concept that follows answers a problem the reader has already seen. A chapter
 * with no honest wall must not fake one: leave the block out and say in the intro
 * that the chapter sits outside the running project.
 *
 * In a bridge course (Django/NestJS/Spring… taught from Laravel), `knownStack`
 * and `known` carry the mapping line the bridge archetype relies on, so the wall
 * reads as a ticket — "here is the feature; here is what you would reach for in
 * the stack you know" — rather than as a discovery.
 *
 * Block shape:
 *   { type: 'wall',
 *     milestone: 'M2',                       // M0…M6, M7, or an O-* option id
 *     symptom: '<p>Anyone can post as …</p>',// html, required
 *     endpoint: 'POST /v1/posts',            // optional, where it shows
 *     knownStack: 'Laravel',                 // optional, bridge courses
 *     known: 'Sanctum + a Policy',           // optional, bridge courses
 *     unlocks: ['Token auth', 'Ownership'] } // optional, what the chapter adds
 */
export default function renderWall(block) {
  const wrap = document.createElement('aside');
  wrap.className = 'wall';
  wrap.setAttribute('role', 'note');

  const icon = document.createElement('div');
  icon.className = 'wall-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = block.icon || '🧱';
  wrap.appendChild(icon);

  const body = document.createElement('div');
  body.className = 'wall-body';

  const head = document.createElement('div');
  head.className = 'wall-head';

  const label = document.createElement('span');
  label.className = 'wall-label';
  label.textContent = block.label || t('wall');
  head.appendChild(label);

  if (block.milestone) {
    const badge = document.createElement('span');
    badge.className = 'wall-milestone';
    badge.textContent = block.milestone;
    head.appendChild(badge);
  }
  body.appendChild(head);

  if (block.symptom) {
    const symptom = document.createElement('div');
    symptom.className = 'wall-symptom';
    symptom.innerHTML = block.symptom;
    body.appendChild(symptom);
  } else if (block.text) {
    const p = document.createElement('p');
    p.className = 'wall-symptom';
    setInline(p, block.text);
    body.appendChild(p);
  }

  if (block.endpoint) {
    const row = document.createElement('p');
    row.className = 'wall-endpoint';
    const key = document.createElement('span');
    key.className = 'wall-endpoint-label';
    key.textContent = t('wall_endpoint');
    const code = document.createElement('code');
    code.textContent = block.endpoint;
    row.append(key, code);
    body.appendChild(row);
  }

  if (block.known) {
    const row = document.createElement('p');
    row.className = 'wall-known';
    const key = document.createElement('span');
    key.className = 'wall-known-label';
    key.textContent = t('wall_known').replace('{stack}', block.knownStack || t('wall_known_stack'));
    const value = document.createElement('span');
    setInline(value, block.known);
    row.append(key, value);
    body.appendChild(row);
  }

  if (Array.isArray(block.unlocks) && block.unlocks.length) {
    const wrapUnlocks = document.createElement('div');
    wrapUnlocks.className = 'wall-unlocks';

    const key = document.createElement('div');
    key.className = 'wall-unlocks-label';
    key.textContent = t('wall_unlocks');
    wrapUnlocks.appendChild(key);

    const list = document.createElement('ul');
    block.unlocks.forEach((item) => {
      const li = document.createElement('li');
      setInline(li, item);
      list.appendChild(li);
    });
    wrapUnlocks.appendChild(list);
    body.appendChild(wrapUnlocks);
  }

  wrap.appendChild(body);
  return wrap;
}
