import { t } from '../i18n.js';
import { setInline } from './inline.js';

/**
 * The "tech sheet" block — what a reader needs to run a published container
 * image without reading its code: image reference, ports, commands, probes,
 * and the environment variables a chapter adds.
 *
 * Block shape:
 *   { type: 'tech-sheet',
 *     image: 'docker.io/15932/tribu-api:1.0.1',   // required, shown as code
 *     title: 'API Tribu',                          // optional
 *     facts: [{ label: 'Port', value: '8000' }],   // optional, inline html values
 *     env: [{ name: 'DJANGO_SECRET_KEY',           // optional
 *             value: '<64 caractères aléatoires>', // or default: '…' (shown as default)
 *             role: 'Signe les jetons',
 *             required: true }],
 *     note: 'One sentence under the tables' }      // optional, inline html
 */
export default function renderTechSheet(block) {
  const wrap = document.createElement('section');
  wrap.className = 'tech-sheet';
  wrap.setAttribute('aria-label', block.title || t('tech_sheet'));

  const header = document.createElement('div');
  header.className = 'tech-sheet-header';
  const label = document.createElement('span');
  label.className = 'tech-sheet-label';
  label.textContent = `🧾 ${t('tech_sheet')}`;
  header.appendChild(label);
  if (block.title) {
    const title = document.createElement('span');
    title.className = 'tech-sheet-title';
    setInline(title, block.title);
    header.appendChild(title);
  }
  wrap.appendChild(header);

  const body = document.createElement('div');
  body.className = 'tech-sheet-body';

  if (block.image) {
    const row = document.createElement('p');
    row.className = 'tech-sheet-image';
    const key = document.createElement('span');
    key.className = 'tech-sheet-key';
    key.textContent = t('tech_sheet_image');
    const code = document.createElement('code');
    code.textContent = block.image;
    row.append(key, code);
    body.appendChild(row);
  }

  if (Array.isArray(block.facts) && block.facts.length) {
    const dl = document.createElement('dl');
    dl.className = 'tech-sheet-facts';
    block.facts.forEach((fact) => {
      const dt = document.createElement('dt');
      setInline(dt, fact.label);
      const dd = document.createElement('dd');
      setInline(dd, fact.value);
      dl.append(dt, dd);
    });
    body.appendChild(dl);
  }

  if (Array.isArray(block.env) && block.env.length) {
    const scroller = document.createElement('div');
    scroller.className = 'tech-sheet-scroll';
    scroller.tabIndex = 0;
    scroller.setAttribute('role', 'region');
    scroller.setAttribute('aria-label', t('tech_sheet_env'));
    const table = document.createElement('table');
    table.className = 'tech-sheet-env';
    const caption = document.createElement('caption');
    caption.textContent = t('tech_sheet_env');
    table.appendChild(caption);
    const head = table.createTHead().insertRow();
    [t('tech_sheet_variable'), t('tech_sheet_value'), t('tech_sheet_role')].forEach((text) => {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = text;
      head.appendChild(th);
    });
    const tbody = table.createTBody();
    block.env.forEach((variable) => {
      const row = tbody.insertRow();
      const name = row.insertCell();
      const code = document.createElement('code');
      code.textContent = variable.name;
      name.appendChild(code);
      if (variable.required) {
        const badge = document.createElement('span');
        badge.className = 'tech-sheet-required';
        badge.textContent = t('tech_sheet_required');
        name.appendChild(badge);
      }
      const value = row.insertCell();
      if (variable.value != null) {
        setInline(value, variable.value);
      } else if (variable.default != null) {
        const span = document.createElement('span');
        span.className = 'tech-sheet-default';
        span.textContent = `${t('tech_sheet_default')} `;
        const code2 = document.createElement('code');
        code2.textContent = variable.default;
        value.append(span, code2);
      } else {
        value.textContent = '—';
      }
      const role = row.insertCell();
      setInline(role, variable.role || '');
    });
    scroller.appendChild(table);
    body.appendChild(scroller);
  }

  if (block.note) {
    const note = document.createElement('p');
    note.className = 'tech-sheet-note';
    setInline(note, block.note);
    body.appendChild(note);
  }

  wrap.appendChild(body);
  return wrap;
}
