import { t } from '../i18n.js';
import { setInline } from './inline.js';

/**
 * The "cost sheet" block — what a hands-on step costs and how to stop paying.
 * Every lab that creates billable resources carries one, so the reader knows
 * before creating anything what keeps running if they walk away.
 *
 * Block shape:
 *   { type: 'cost-sheet',
 *     title: 'Jalon C4 — base managée',           // optional
 *     offer: 'Compte payant ; crédits possibles', // optional, inline html
 *     region: 'eu-west-3 (Paris)',                // optional
 *     resources: [{ name: 'RDS db.t4g.micro',     // required, at least one
 *                   price: '≈ 0,02 $/h',
 *                   note: 'facturée tant qu’elle existe, même arrêtée 7 jours max' }],
 *     estimate: '≈ 0,10 $ pour ce chapitre si tu détruis tout à la fin', // required
 *     ifForgotten: '≈ 15 $/mois',                 // optional
 *     teardown: ['aws rds delete-db-instance …'], // required: steps, inline html
 *     check: 'Commande qui prouve qu’il ne reste rien', // optional, inline html
 *     source: { href, label } }                   // optional pricing page
 */
export default function renderCostSheet(block) {
  const wrap = document.createElement('section');
  wrap.className = 'cost-sheet';
  wrap.setAttribute('aria-label', block.title || t('cost_sheet'));

  const header = document.createElement('div');
  header.className = 'cost-sheet-header';
  const label = document.createElement('span');
  label.className = 'cost-sheet-label';
  label.textContent = `💳 ${t('cost_sheet')}`;
  header.appendChild(label);
  if (block.title) {
    const title = document.createElement('span');
    title.className = 'cost-sheet-title';
    setInline(title, block.title);
    header.appendChild(title);
  }
  wrap.appendChild(header);

  const body = document.createElement('div');
  body.className = 'cost-sheet-body';

  const facts = [
    ['cost_sheet_offer', block.offer],
    ['cost_sheet_region', block.region],
  ].filter(([, value]) => value);
  if (facts.length) {
    const dl = document.createElement('dl');
    dl.className = 'cost-sheet-facts';
    facts.forEach(([key, value]) => {
      const dt = document.createElement('dt');
      dt.textContent = t(key);
      const dd = document.createElement('dd');
      setInline(dd, value);
      dl.append(dt, dd);
    });
    body.appendChild(dl);
  }

  if (Array.isArray(block.resources) && block.resources.length) {
    const scroller = document.createElement('div');
    scroller.className = 'cost-sheet-scroll';
    scroller.tabIndex = 0;
    scroller.setAttribute('role', 'region');
    scroller.setAttribute('aria-label', t('cost_sheet_resources'));
    const table = document.createElement('table');
    table.className = 'cost-sheet-resources';
    const caption = document.createElement('caption');
    caption.textContent = t('cost_sheet_resources');
    table.appendChild(caption);
    const head = table.createTHead().insertRow();
    [t('cost_sheet_resource'), t('cost_sheet_price'), t('cost_sheet_note')].forEach((text) => {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = text;
      head.appendChild(th);
    });
    const tbody = table.createTBody();
    block.resources.forEach((resource) => {
      const row = tbody.insertRow();
      [resource.name, resource.price, resource.note || ''].forEach((cell) => setInline(row.insertCell(), cell));
    });
    scroller.appendChild(table);
    body.appendChild(scroller);
  }

  const line = (key, value, className) => {
    if (!value) return;
    const p = document.createElement('p');
    p.className = className;
    const k = document.createElement('span');
    k.className = 'cost-sheet-key';
    k.textContent = t(key);
    const v = document.createElement('span');
    setInline(v, value);
    p.append(k, v);
    body.appendChild(p);
  };
  line('cost_sheet_estimate', block.estimate, 'cost-sheet-estimate');
  line('cost_sheet_forgotten', block.ifForgotten, 'cost-sheet-forgotten');

  if (Array.isArray(block.teardown) && block.teardown.length) {
    const holder = document.createElement('div');
    holder.className = 'cost-sheet-teardown';
    const k = document.createElement('div');
    k.className = 'cost-sheet-key';
    k.textContent = t('cost_sheet_teardown');
    const ol = document.createElement('ol');
    block.teardown.forEach((step) => {
      const li = document.createElement('li');
      setInline(li, step);
      ol.appendChild(li);
    });
    holder.append(k, ol);
    body.appendChild(holder);
  }

  line('cost_sheet_check', block.check, 'cost-sheet-check');

  if (block.source?.href) {
    const p = document.createElement('p');
    p.className = 'cost-sheet-source';
    const a = document.createElement('a');
    a.href = block.source.href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = block.source.label || block.source.href;
    p.append(`${t('cost_sheet_source')} `, a);
    body.appendChild(p);
  }

  wrap.appendChild(body);
  return wrap;
}
