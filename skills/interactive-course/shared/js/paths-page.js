/**
 * Controller for paths.html — the curated learning paths.
 */

import { initSite } from './site.js';
import { initPaths } from './paths.js';
import { refreshPathCards } from './path-card.js';

initPaths(initSite());
refreshPathCards();

// Coming back from a course via the back button often restores this page from
// the bfcache, so no module re-runs — repaint every card on restore.
window.addEventListener('pageshow', (e) => {
  if (e.persisted) refreshPathCards();
});
