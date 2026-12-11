/**
 * How a personal list is dressed as a path card.
 *
 * Split out of the editing UI so the dashboard can render read-only list cards
 * without pulling in the course picker and the rename/delete plumbing.
 */

export const LIST_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>';

/** A list has no colour of its own; one is derived from its id, stably. */
const PALETTE = [
  ['#3b82f6', '#8b5cf6'],
  ['#f43f5e', '#f59e0b'],
  ['#10b981', '#22d3ee'],
  ['#8b5cf6', '#ec4899'],
  ['#0ea5e9', '#22c55e'],
  ['#f59e0b', '#ef4444'],
];

/** The `spec` argument buildPathCard() expects, for a stored list. */
export function listCardSpec(list) {
  const [from, to] = paletteFor(list.id);
  return { id: list.id, icon: LIST_ICON, from, to, title: list.name, desc: '' };
}

function paletteFor(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}
