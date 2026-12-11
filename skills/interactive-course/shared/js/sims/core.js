/**
 * Socle des simulations interactives — le bloc `{ type: 'sim' }`.
 *
 * Un cours décrit une simulation dans un module à lui (courses/<slug>/sims/*.js)
 * avec `defineSim(name, mount)`, puis la place dans un chapitre :
 *
 *   import { simPool } from '../sims/data.js';
 *   blocks: [{ type: 'sim', sim: simPool, tag?: '…', caption?: '…' }]
 *
 * `mount(host)` reçoit l'élément hôte et construit la simulation avec `createSim`.
 * Rien ici ne touche au DOM au chargement du module : les fichiers de chapitre
 * restent importables dans Node par scripts/validate-courses.mjs.
 *
 * Trois genres, choisis par les options de `createSim` :
 *   - animée (par défaut) : Lecture / Pause, Pas à pas, Réinitialiser, Vitesse ;
 *   - manipulable : animée + `extra(controls, api)` qui ajoute curseurs et cases ;
 *   - statique cliquable : `animated: false`, éléments rendus avec `clickable()`.
 *
 * Accessibilité : <title>/<desc> sur le SVG, légende textuelle, état en clair
 * dans la zone `caption` (aria-live), contrôles au clavier, pas de lecture
 * automatique, prefers-reduced-motion respecté, pause hors de l'écran.
 */
import { t } from '../i18n.js';

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

/** Toutes les simulations montées, par nom — utile aux tests (window.__sims). */
export const registry = {};

export function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

// ------------------------------------------------------------ fabrique DOM

/** Élément SVG. */
export function S(tag, attrs, text) {
  const el = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) el.setAttribute(k, attrs[k]);
  if (text !== undefined && text !== null) el.textContent = text;
  return el;
}

/** Élément HTML. */
export function H(tag, attrs, text) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const k in attrs) {
      if (attrs[k] === undefined) continue;
      if (k === 'class') el.className = attrs[k];
      else el.setAttribute(k, attrs[k]);
    }
  }
  if (text !== undefined) el.textContent = text;
  return el;
}

// ------------------------------------------------------------ dessin

/**
 * Boîte avec un libellé et un sous-libellé facultatif.
 * Classes de remplissage : s-box, s-zone, s-ok, s-err (tirets), s-warn
 * (pointillés), s-info, s-idle (tirets fins). Les motifs de trait doublent la
 * couleur : l'information ne repose jamais sur la couleur seule.
 */
export function box(g, x, y, w, h, cls, label, sub, rx) {
  const grp = S('g');
  grp.appendChild(S('rect', { x, y, width: w, height: h, rx: rx === undefined ? 7 : rx, class: cls }));
  if (label) grp.appendChild(S('text', { x: x + w / 2, y: y + (sub ? h / 2 - 3 : h / 2 + 4.5), 'text-anchor': 'middle', class: 's-text' }, label));
  if (sub) grp.appendChild(S('text', { x: x + w / 2, y: y + h / 2 + 12, 'text-anchor': 'middle', class: 's-small' }, sub));
  g.appendChild(grp);
  return grp;
}

/** Texte. Classes : s-text, s-small, s-muted, s-title. */
export function text(g, x, y, value, cls, anchor) {
  const el = S('text', { x, y, class: cls || 's-text', 'text-anchor': anchor || 'start' }, value);
  g.appendChild(el);
  return el;
}

/** Ligne. Classes : s-line, s-arrow, s-hl. */
export function line(g, x1, y1, x2, y2, cls) {
  const l = S('line', { x1, y1, x2, y2, class: cls || 's-line' });
  g.appendChild(l);
  return l;
}

/** Flèche (marqueur propre au SVG de la simulation). */
/** Pointe de flèche du SVG, pour un <path> ou une <polyline> : `'marker-end': arrowHead(svg)`. */
export function arrowHead(svg) {
  return `url(#${svg._arrowId})`;
}

export function arrow(svg, g, x1, y1, x2, y2, cls) {
  const l = S('line', { x1, y1, x2, y2, class: cls || 's-arrow', 'marker-end': `url(#${svg._arrowId})` });
  g.appendChild(l);
  return l;
}

/**
 * Groupe cliquable et focalisable (Tab puis Entrée ou Espace).
 * `label` sert d'aria-label et permet de rendre le focus après un redessin.
 */
export function clickable(g, label, pressed, onClick) {
  const grp = S('g', { class: 'clickable', tabindex: '0', role: 'button', 'aria-label': label, 'aria-pressed': pressed ? 'true' : 'false' });
  grp.addEventListener('click', onClick);
  grp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  });
  g.appendChild(grp);
  return grp;
}

/** Après un redessin, remet le focus clavier sur l'élément `label`. */
export function focusAfterRender(svg, label) {
  const el = [...svg.querySelectorAll('[aria-label]')].find((e) => e.getAttribute('aria-label') === label);
  if (el) el.focus();
}

function newSvg(w, h, title, desc) {
  const id = `sim${++uid}`;
  const svg = S('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-labelledby': `${id}t ${id}d` });
  svg.appendChild(S('title', { id: `${id}t` }, title));
  svg.appendChild(S('desc', { id: `${id}d` }, desc || ''));
  const defs = S('defs');
  const mk = S('marker', { id: `${id}a`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
  mk.appendChild(S('path', { d: 'M0,0 L10,5 L0,10 z', class: 's-marker' }));
  defs.appendChild(mk);
  svg.appendChild(defs);
  svg._arrowId = `${id}a`;
  const layer = S('g');
  svg.appendChild(layer);
  svg._layer = layer;
  return svg;
}

function clear(svg) {
  const l = svg._layer;
  while (l.firstChild) l.removeChild(l.firstChild);
  return l;
}

// ------------------------------------------------------------ lecteur

/**
 * Construit une simulation dans `host`.
 *
 * opts :
 *   name       identifiant unique (registry, tests)
 *   title      titre affiché et <title> du SVG
 *   desc       description longue pour les lecteurs d'écran (requis)
 *   w, h       viewBox
 *   animated   false pour un schéma statique cliquable (défaut true)
 *   baseMs     intervalle entre deux pas à vitesse 1× (défaut 900)
 *   init()     -> état initial
 *   step(s)    -> avance d'un pas ; renvoie false quand c'est fini
 *   render(svg, layer, s)  dessine l'état
 *   caption(s) -> HTML expliquant l'état courant (obligatoire)
 *   metrics(s) -> HTML de compteurs (facultatif)
 *   legend     HTML de légende (requis : la couleur seule ne porte jamais le sens)
 *   extra(controls, api)  ajoute curseurs / cases (simulation manipulable)
 *
 * Renvoie une api : reset, stop, play, step, redraw, get, isFinished.
 */
/** Bouton « glyphe + texte » : le glyphe est masqué aux lecteurs d'écran. */
function setBtn(btn, glyph, label) {
  btn.replaceChildren(H('span', { 'aria-hidden': 'true' }, `${glyph} `), document.createTextNode(label));
  return btn;
}

export function createSim(host, opts) {
  const animated = opts.animated !== false;
  const head = H('div', { class: 'sim-head' });
  head.appendChild(H('strong', {}, opts.title));
  head.appendChild(H('span', { class: 'sim-tag' }, host.dataset.simTag || t('sim_tag', 'Simulation — modèle simplifié')));
  host.appendChild(head);

  const body = H('div', { class: 'sim-body' });
  const svg = newSvg(opts.w, opts.h, opts.svgTitle || opts.title, opts.desc);
  body.appendChild(svg);
  host.appendChild(body);

  let metrics = null;
  if (opts.metrics) {
    metrics = H('div', { class: 'sim-metrics', 'aria-live': 'off' });
    host.appendChild(metrics);
  }
  if (opts.legend) {
    const lg = H('div', { class: 'sim-legend' });
    lg.innerHTML = opts.legend;
    host.appendChild(lg);
  }
  const cap = H('p', { class: 'sim-caption', 'aria-live': 'polite' });
  host.appendChild(cap);
  const ctr = H('div', { class: 'sim-controls' });
  host.appendChild(ctr);

  let st = null;
  let timer = null;
  let finished = false;
  let speed = 1;
  let playBtn = null;
  let stepBtn = null;
  const api = {};

  function draw() {
    opts.render(svg, clear(svg), st);
    // role=img rend ses enfants muets pour les lecteurs d'écran : un schéma
    // qui contient des boutons doit rester un groupe pour qu'on les atteigne.
    svg.setAttribute('role', svg.querySelector('.clickable') ? 'group' : 'img');
    cap.innerHTML = opts.caption(st) + (finished && animated ? ` <b>${t('sim_finished', '(Fin. « Réinitialiser » pour rejouer.)')}</b>` : '');
    if (metrics) metrics.innerHTML = opts.metrics(st);
  }
  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    // Pendant la lecture, la légende change à chaque pas : on ne l'annonce
    // qu'à l'arrêt, sinon un lecteur d'écran empile les annonces.
    cap.setAttribute('aria-live', 'polite');
    if (playBtn) setBtn(playBtn, '▶', t('sim_play', 'Lecture'));
  }
  function stepOnce() {
    if (finished) return false;
    // Un schéma statique (animated: false) n'a pas besoin de `step`.
    const more = typeof opts.step === 'function' ? opts.step(st) : false;
    if (more === false) {
      finished = true;
      stop();
    }
    draw();
    if (stepBtn) stepBtn.disabled = finished;
    if (playBtn) playBtn.disabled = finished;
    return !finished;
  }
  function play() {
    if (!playBtn || finished || timer) return;
    timer = setInterval(stepOnce, Math.round((opts.baseMs || 900) / speed));
    cap.setAttribute('aria-live', 'off');
    setBtn(playBtn, '⏸', t('sim_pause', 'Pause'));
  }
  function reset() {
    stop();
    finished = false;
    st = opts.init();
    if (stepBtn) {
      stepBtn.disabled = false;
      playBtn.disabled = false;
    }
    draw();
  }

  if (animated) {
    playBtn = H('button', { type: 'button', class: 'sim-btn primary' });
    playBtn.addEventListener('click', () => (timer ? stop() : play()));
    stepBtn = setBtn(H('button', { type: 'button', class: 'sim-btn' }), '⏭', t('sim_step', 'Pas à pas'));
    stepBtn.addEventListener('click', () => {
      stop();
      stepOnce();
    });
    const rs = setBtn(H('button', { type: 'button', class: 'sim-btn' }), '↺', t('sim_reset', 'Réinitialiser'));
    rs.addEventListener('click', reset);
    const lab = H('label');
    lab.appendChild(document.createTextNode(t('sim_speed', 'Vitesse')));
    const sel = H('select', { 'aria-label': t('sim_speed_aria', 'Vitesse de la simulation') });
    [['0.5', '0,5×'], ['1', '1×'], ['2', '2×'], ['4', '4×']].forEach(([v, l]) => {
      const op = H('option', { value: v }, l);
      if (v === '1') op.selected = true;
      sel.appendChild(op);
    });
    sel.addEventListener('change', () => {
      speed = parseFloat(sel.value);
      if (timer) {
        stop();
        play();
      }
    });
    lab.appendChild(sel);
    ctr.append(playBtn, stepBtn, rs, lab);
  }

  Object.assign(api, {
    reset, stop, play, step: stepOnce, redraw: draw,
    get: () => st, isFinished: () => finished,
    controls: ctr, host,
  });
  if (opts.extra) opts.extra(ctr, api);
  if (animated && prefersReducedMotion()) {
    ctr.appendChild(H('span', { class: 'sim-note' }, t('sim_reduced', 'Mouvement réduit : pas de lecture automatique, utilise « Pas à pas ».')));
  }
  reset();
  if (!animated) ctr.hidden = ctr.childElementCount === 0;

  // Une simulation qui sort de l'écran se met en pause.
  if (animated && typeof IntersectionObserver === 'function') {
    new IntersectionObserver((entries) => {
      if (entries.some((e) => !e.isIntersecting)) stop();
    }).observe(host);
  }

  registry[opts.name] = api;
  return api;
}

/** Curseur étiqueté ; `fmt(v)` formate la valeur affichée. */
export function slider(ctr, label, min, max, stepv, value, fmt, onChange) {
  const lab = H('label');
  lab.appendChild(document.createTextNode(label));
  const inp = H('input', { type: 'range', min, max, step: stepv, value });
  inp.setAttribute('aria-label', label);
  const out = H('output', {}, fmt(value));
  inp.addEventListener('input', () => {
    out.textContent = fmt(+inp.value);
    onChange(+inp.value);
  });
  lab.append(inp, out);
  ctr.appendChild(lab);
  return inp;
}

/** Case à cocher étiquetée. */
export function toggle(ctr, label, checked, onChange) {
  const lab = H('label');
  const inp = H('input', { type: 'checkbox' });
  inp.checked = !!checked;
  inp.addEventListener('change', () => onChange(inp.checked));
  lab.append(inp, document.createTextNode(label));
  ctr.appendChild(lab);
  return inp;
}

/** Bouton d'action supplémentaire. */
export function button(ctr, label, onClick) {
  const b = H('button', { type: 'button', class: 'sim-btn' }, label);
  b.addEventListener('click', onClick);
  ctr.appendChild(b);
  return b;
}

/**
 * Déclare une simulation. Pur : ne touche pas au DOM, se contente de renvoyer
 * l'objet que le bloc `{ type: 'sim', sim }` attend.
 */
export function defineSim(name, mount) {
  if (typeof mount !== 'function') throw new TypeError(`defineSim(${name}) : mount doit être une fonction`);
  return Object.freeze({ kind: 'sim', name, mount });
}
