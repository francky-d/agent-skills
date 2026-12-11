import { highlight } from '../highlight.js';
import { t } from '../i18n.js';

let uid = 0;
const nextId = (prefix) => `${prefix}-${++uid}`;

/**
 * Block shape:
 *   { type: 'code', lang: 'js', code: '…' }
 *   { type: 'code', tabs: [{ name: 'Before', lang: 'js', code: '…' }, { name: 'After', lang: 'js', code: '…' }] }
 *
 * Optional, on the block (single code) or on each tab:
 *   run:    { href: 'https://go.dev/play/p/…', label?: '▶ Go Playground' }  — opens the snippet where it runs
 *   output: { text: '…', label?: 'Sortie obtenue sur go1.27.4' }            — the real output, shown under the code
 */
export default function renderCodeBlock(block) {
  const wrap = document.createElement('div');
  wrap.className = 'code-block';
  wrap.setAttribute('data-tabs', '');

  const tabs = block.tabs || [{
    name: block.filename || block.lang || 'code', filename: block.filename, lang: block.lang, code: block.code,
    run: block.run, output: block.output,
  }];

  if (tabs.length > 1) {
    const tabBar = document.createElement('div');
    tabBar.className = 'code-tabs';
    tabBar.setAttribute('role', 'tablist');

    tabs.forEach((tab, i) => {
      const tabBtn = document.createElement('button');
      tabBtn.className = 'code-tab';
      tabBtn.setAttribute('role', 'tab');
      tabBtn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      const panelId = nextId('panel');
      tab._panelId = panelId;
      tabBtn.setAttribute('aria-controls', panelId);
      tabBtn.textContent = tab.name;
      tabBar.appendChild(tabBtn);
    });
    wrap.appendChild(tabBar);
  }

  tabs.forEach((tab, i) => {
    const panel = document.createElement('div');
    panel.className = 'code-panel' + (i === 0 ? ' active' : '');
    panel.setAttribute('role', 'tabpanel');
    panel.id = tab._panelId || nextId('panel');

    const toolbar = document.createElement('div');
    toolbar.className = 'code-toolbar';
    const filename = document.createElement('span');
    filename.textContent = tab.filename || tab.name || tab.lang || '';
    const copyBtn = document.createElement('button');
    copyBtn.className = 'copy-btn';
    copyBtn.textContent = 'Copy';
    const codeId = nextId('code');
    copyBtn.setAttribute('data-copy-target', codeId);
    toolbar.appendChild(filename);
    const actions = document.createElement('span');
    actions.className = 'code-actions';
    if (tab.run && tab.run.href) {
      const run = document.createElement('a');
      run.className = 'run-btn';
      run.href = tab.run.href;
      run.target = '_blank';
      run.rel = 'noopener';
      run.textContent = tab.run.label || `▶ ${t('code_run', 'Run')}`;
      // Le nom accessible garde le texte visible (WCAG 2.5.3) ; on y ajoute
      // seulement l'ouverture dans un nouvel onglet, pour les lecteurs d'écran.
      const hint = document.createElement('span');
      hint.className = 'run-sr';
      hint.textContent = ` ${t('code_new_tab', '(new tab)')}`;
      run.appendChild(hint);
      actions.appendChild(run);
    }
    actions.appendChild(copyBtn);
    toolbar.appendChild(actions);

    const pre = document.createElement('pre');
    pre.tabIndex = 0;
    const codeEl = document.createElement('code');
    codeEl.id = codeId;
    codeEl.innerHTML = highlight(tab.code || '', tab.lang || block.lang);
    pre.appendChild(codeEl);

    panel.appendChild(toolbar);
    panel.appendChild(pre);
    if (tab.output && tab.output.text != null) {
      const out = document.createElement('div');
      out.className = 'code-output';
      const label = document.createElement('div');
      label.className = 'code-output-label';
      label.textContent = tab.output.label || t('code_output', 'Output');
      const outPre = document.createElement('pre');
      outPre.tabIndex = 0;
      outPre.textContent = String(tab.output.text).replace(/\s+$/, '');
      out.append(label, outPre);
      panel.appendChild(out);
    }
    wrap.appendChild(panel);
  });

  return wrap;
}
