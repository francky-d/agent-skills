/**
 * Controller for lists.html — the reader's own course lists, where they are
 * created and edited. The dashboard only summarises them.
 */

import { initSite } from './site.js';
import { initCustomLists } from './custom-lists-ui.js';
import { refreshPathCards } from './path-card.js';

initCustomLists(initSite());

// Finishing a chapter then hitting Back restores this page from the bfcache,
// so no module re-runs — repaint the progress every card shows.
window.addEventListener('pageshow', (e) => {
  if (e.persisted) refreshPathCards();
});
