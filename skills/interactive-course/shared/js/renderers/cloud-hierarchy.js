import { t } from '../i18n.js';
import { setInline } from './inline.js';

/**
 * The "cloud-hierarchy" block — a resource hierarchy the reader can explore.
 *
 * Drawn with nested HTML boxes rather than an SVG, because containment is the
 * point (an account lives *in* an organisational unit) and because boxes reflow
 * on a phone where an SVG only shrinks until its text is unreadable.
 *
 * Every level name is always visible; selecting a level shows its definition,
 * role and example in a panel under the tree. Identity and billing are not
 * levels of the hierarchy: they are "attachments" that point at the levels they
 * apply to, shown as badges on those levels and listed under the tree.
 *
 * Block shape:
 *   { type: 'cloud-hierarchy',
 *     label: 'Text alternative describing the whole figure',   // required
 *     caption: 'One line under the figure',                    // optional
 *     views: [{
 *       id: 'solo',                      // unique in the block
 *       title: 'Pour apprendre seul',    // tab label
 *       intro: 'One sentence…',          // optional, inline html
 *       selected: 'account',             // optional node id, defaults to the root
 *       root: Node,
 *       attachments: [{ kind: 'identity' | 'billing', title, text, targets: [nodeId] }],
 *     }] }
 *
 *   Node = { id, name, kind, role, definition?, example?, tone?, children?: Node[] }
 *     kind — the level's generic name ("Compte"), name — this instance ("prod")
 *     tone — accent | secondary | success | warning | pink | danger
 *            (defaults to a colour per depth)
 */

const DEPTH_TONES = ['accent', 'secondary', 'success', 'warning', 'pink'];
const TONES = new Set([...DEPTH_TONES, 'danger']);
const ATTACHMENT_ICONS = { identity: '👤', billing: '💳' };

let uid = 0;
const nextId = (prefix) => `${prefix}-${++uid}`;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function attachmentLabel(kind) {
  return kind === 'billing' ? t('hierarchy_billing') : t('hierarchy_identity');
}

function renderView(view) {
  const panel = el('div', 'ch-view');
  const nodes = new Map(); // node id -> { data, box, button }
  const attachments = Array.isArray(view.attachments) ? view.attachments : [];

  if (view.intro) {
    const intro = el('p', 'ch-intro');
    setInline(intro, view.intro);
    panel.appendChild(intro);
  }

  const detail = el('div', 'ch-detail');
  detail.setAttribute('aria-live', 'polite');

  const showNode = (id) => {
    const entry = nodes.get(id);
    if (!entry) return;
    nodes.forEach(({ button }) => button.setAttribute('aria-pressed', 'false'));
    entry.button.setAttribute('aria-pressed', 'true');
    attachmentButtons.forEach((button) => button.setAttribute('aria-pressed', 'false'));
    nodes.forEach(({ box }) => box.classList.remove('ch-targeted'));

    detail.replaceChildren();
    detail.dataset.tone = entry.tone;
    detail.appendChild(el('div', 'ch-detail-kind', entry.data.kind));
    detail.appendChild(el('div', 'ch-detail-name', entry.data.name));
    if (entry.data.role) {
      const role = el('p', 'ch-detail-role');
      setInline(role, entry.data.role);
      detail.appendChild(role);
    }
    if (entry.data.definition) {
      const definition = el('p', 'ch-detail-text');
      setInline(definition, entry.data.definition);
      detail.appendChild(definition);
    }
    if (entry.data.example) {
      const example = el('p', 'ch-detail-example');
      example.appendChild(el('span', 'ch-detail-example-label', t('hierarchy_example')));
      const value = el('span');
      setInline(value, entry.data.example);
      example.appendChild(value);
      detail.appendChild(example);
    }
  };

  const attachmentButtons = [];
  const showAttachment = (attachment, button) => {
    nodes.forEach(({ button: nodeButton }) => nodeButton.setAttribute('aria-pressed', 'false'));
    attachmentButtons.forEach((other) => other.setAttribute('aria-pressed', 'false'));
    button.setAttribute('aria-pressed', 'true');
    nodes.forEach(({ box }, id) => {
      box.classList.toggle('ch-targeted', (attachment.targets || []).includes(id));
    });

    detail.replaceChildren();
    detail.dataset.tone = 'neutral';
    detail.appendChild(el('div', 'ch-detail-kind', attachmentLabel(attachment.kind)));
    detail.appendChild(el('div', 'ch-detail-name', attachment.title));
    if (attachment.text) {
      const text = el('p', 'ch-detail-text');
      setInline(text, attachment.text);
      detail.appendChild(text);
    }
    // The highlight on the targeted boxes is visual only: say it in words too.
    const targets = (attachment.targets || []).map((id) => nodes.get(id)?.data.name).filter(Boolean);
    if (targets.length) {
      const applies = el('p', 'ch-detail-example');
      applies.appendChild(el('span', 'ch-detail-example-label', t('hierarchy_applies_to')));
      applies.appendChild(el('span', null, targets.join(' · ')));
      detail.appendChild(applies);
    }
  };

  const renderNode = (data, depth) => {
    const tone = TONES.has(data.tone) ? data.tone : DEPTH_TONES[depth % DEPTH_TONES.length];
    const box = el('div', 'ch-node');
    box.dataset.tone = tone;
    if (!data.children?.length) box.classList.add('ch-leaf');

    const button = el('button', 'ch-node-btn');
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    button.appendChild(el('span', 'ch-node-kind', data.kind));
    button.appendChild(el('span', 'ch-node-name', data.name));

    const badges = attachments.filter((a) => (a.targets || []).includes(data.id));
    if (badges.length) {
      const wrap = el('span', 'ch-node-badges');
      badges.forEach((a) => {
        const badge = el('span', 'ch-badge');
        badge.dataset.kind = a.kind;
        const icon = el('span', null, ATTACHMENT_ICONS[a.kind] || '•');
        icon.setAttribute('aria-hidden', 'true');
        badge.appendChild(icon);
        badge.appendChild(el('span', 'ch-sr-only', `${attachmentLabel(a.kind)} : ${a.title}`));
        wrap.appendChild(badge);
      });
      button.appendChild(wrap);
    }

    button.addEventListener('click', () => showNode(data.id));
    box.appendChild(button);
    nodes.set(data.id, { data, box, button, tone });

    if (data.children?.length) {
      const children = el('div', 'ch-children');
      data.children.forEach((child) => children.appendChild(renderNode(child, depth + 1)));
      box.appendChild(children);
    }
    return box;
  };

  const tree = el('div', 'ch-tree');
  if (view.root) tree.appendChild(renderNode(view.root, 0));
  panel.appendChild(tree);

  if (attachments.length) {
    const wrap = el('div', 'ch-attachments');
    wrap.appendChild(el('div', 'ch-attachments-label', t('hierarchy_attachments')));
    const list = el('div', 'ch-attachments-list');
    attachments.forEach((attachment) => {
      const button = el('button', 'ch-attachment');
      button.type = 'button';
      button.dataset.kind = attachment.kind;
      button.setAttribute('aria-pressed', 'false');
      const icon = el('span', null, ATTACHMENT_ICONS[attachment.kind] || '•');
      icon.setAttribute('aria-hidden', 'true');
      button.appendChild(icon);
      button.appendChild(el('span', 'ch-attachment-kind', attachmentLabel(attachment.kind)));
      button.appendChild(el('span', 'ch-attachment-title', attachment.title));
      button.addEventListener('click', () => showAttachment(attachment, button));
      attachmentButtons.push(button);
      list.appendChild(button);
    });
    wrap.appendChild(list);
    panel.appendChild(wrap);
  }

  panel.appendChild(el('p', 'ch-hint', t('hierarchy_hint')));
  panel.appendChild(detail);

  const initial = nodes.has(view.selected) ? view.selected : view.root?.id;
  if (initial != null) showNode(initial);

  return panel;
}

export default function renderCloudHierarchy(block) {
  const wrap = el('figure', 'cloud-hierarchy');
  wrap.setAttribute('role', 'group');
  if (block.label) wrap.setAttribute('aria-label', block.label);

  const views = Array.isArray(block.views) ? block.views : [];
  const panels = views.map((view) => {
    const panel = renderView(view);
    panel.id = nextId('ch-view');
    return panel;
  });

  if (views.length > 1) {
    const tabBar = el('div', 'ch-tabs');
    tabBar.setAttribute('role', 'tablist');
    tabBar.setAttribute('aria-label', t('hierarchy_views'));

    const tabs = views.map((view, i) => {
      const tab = el('button', 'ch-tab', view.title);
      tab.type = 'button';
      tab.id = nextId('ch-tab');
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panels[i].id);
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', tab.id);
      return tab;
    });

    const select = (index, focus = false) => {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      if (focus) tabs[index].focus();
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i));
      // Arrow keys move between tabs, as the ARIA tabs pattern expects.
      tab.addEventListener('keydown', (event) => {
        const last = tabs.length - 1;
        let next = null;
        if (event.key === 'ArrowRight') next = i === last ? 0 : i + 1;
        else if (event.key === 'ArrowLeft') next = i === 0 ? last : i - 1;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = last;
        if (next == null) return;
        event.preventDefault();
        select(next, true);
      });
      tabBar.appendChild(tab);
    });

    wrap.appendChild(tabBar);
    select(0);
  }

  panels.forEach((panel) => wrap.appendChild(panel));

  if (block.caption) {
    const caption = el('figcaption', 'diagram-caption');
    setInline(caption, block.caption);
    wrap.appendChild(caption);
  }

  return wrap;
}
