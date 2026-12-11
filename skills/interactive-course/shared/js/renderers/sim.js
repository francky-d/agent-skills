import { setInline } from './inline.js';
import { registry } from '../sims/core.js';
import { t } from '../i18n.js';

/**
 * Le bloc `sim` — un schéma interactif (animé, manipulable ou cliquable).
 *
 * Block shape:
 *   { type: 'sim',
 *     sim: simPool,            // objet renvoyé par defineSim() (shared/js/sims/core.js)
 *     tag?: 'Simulation JS, pas du Go réel',  // bandeau, défaut t('sim_tag')
 *     caption?: '…' }          // inline HTML sous la simulation
 *
 * À réserver aux notions qui se déroulent dans le temps ou dont un réglage
 * change visiblement le résultat ; un schéma fixe reste un bloc `svg`.
 */
export default function renderSim(block) {
  const wrap = document.createElement('figure');
  wrap.className = 'sim';
  if (block.tag) wrap.dataset.simTag = block.tag;

  const sim = block.sim;
  if (!sim || typeof sim.mount !== 'function') {
    wrap.dataset.simError = 'invalid';
    wrap.textContent = t('sim_invalid', 'Simulation invalide : `sim` doit venir de defineSim().');
    wrap.style.color = 'var(--danger)';
    return wrap;
  }
  wrap.dataset.sim = sim.name;
  try {
    sim.mount(wrap);
  } catch (err) {
    console.error(`simulation ${sim.name} :`, err);
    wrap.dataset.simError = 'mount';
    wrap.textContent = t('sim_unavailable', 'Simulation {name} indisponible.').replace('{name}', sim.name);
  }

  if (block.caption) {
    const cap = document.createElement('figcaption');
    cap.className = 'diagram-caption';
    setInline(cap, block.caption);
    wrap.appendChild(cap);
  }

  if (typeof window !== 'undefined') window.__sims = registry;
  return wrap;
}
