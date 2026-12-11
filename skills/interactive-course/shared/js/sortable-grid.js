/**
 * Drag-to-reorder for the cards of a grid: how the reader rearranges their
 * lists on lists.html, the way columns move on a kanban board.
 *
 * Pointer Events rather than the HTML5 drag-and-drop API, which is unreliable
 * on touch screens and paints a translucent snapshot that cannot be styled.
 * One code path here serves mouse, pen and finger.
 *
 * The grabbed card stays in the grid as the drop slot and moves through the
 * DOM as the pointer crosses other cards; what follows the pointer is a clone
 * (the "ghost"). Nothing is saved until the drop, and only through `onDrop`, so
 * a cancelled drag (Escape, a system gesture) puts the card back and writes
 * nothing.
 *
 * Listeners are delegated to the container, so re-rendering its children needs
 * no re-wiring. Keyboard reordering is the caller's job: it knows what to
 * focus and announce afterwards.
 */

const THRESHOLD = 6; // px of travel before a press becomes a drag; below it, a click stays a click
const EDGE = 72; // px from the top or bottom of the viewport where the page starts scrolling
const MAX_SPEED = 18; // px per frame at the very edge
const FLIP_MS = 200;
const FLIP_ID = 'sortable-flip';
const EASE = 'cubic-bezier(.2, .7, .3, 1)';

/**
 * @param container element whose element children are the cards
 * @param opts handle     selector of where a card can be grabbed
 *             ghostOmit  selector of parts left out of the ghost, to keep it short
 *             onDrop     (card, index) => void, called only when the order changed
 */
export function makeSortable(container, { handle, ghostOmit = '', onDrop }) {
  let press = null;
  let drag = null;

  container.addEventListener('pointerdown', (e) => {
    if (press || drag || e.button !== 0 || !e.isPrimary) return;
    if (container.children.length < 2) return;
    const grip = e.target.closest(handle);
    if (!grip || !container.contains(grip)) return;
    // A link or another button inside the grab zone keeps its own click.
    const control = e.target.closest('a, button, input, select, textarea, summary, label');
    if (control && control !== grip && grip.contains(control)) return;
    const card = cardOf(e.target);
    if (!card) return;

    press = { id: e.pointerId, x: e.clientX, y: e.clientY, card };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  });

  // A native drag (of selected text, say) would swallow the pointer events.
  container.addEventListener('dragstart', (e) => {
    if (e.target.closest?.(handle)) e.preventDefault();
  });

  function cardOf(node) {
    let n = node;
    while (n && n.parentElement !== container) n = n.parentElement;
    return n || null;
  }

  function onMove(e) {
    if (e.pointerId !== press.id) return;
    if (!drag) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < THRESHOLD) return;
      begin();
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    follow();
    hitTest();
  }

  function onUp(e) {
    if (e.pointerId === press?.id) end(true);
  }

  // The browser took the gesture over (a touch that turned into a scroll).
  function onCancel(e) {
    if (e.pointerId === press?.id) end(false);
  }

  function onKey(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    end(false);
  }

  function begin() {
    const { card } = press;
    const rect = card.getBoundingClientRect();

    const ghost = card.cloneNode(true);
    ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    if (ghostOmit) ghost.querySelectorAll(ghostOmit).forEach((n) => n.remove());
    ghost.classList.add('is-ghost');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    ghost.style.width = `${rect.width}px`;
    document.body.appendChild(ghost);

    card.classList.add('is-drag-source');
    document.documentElement.classList.add('is-sorting');
    window.getSelection()?.removeAllRanges();

    drag = {
      card,
      ghost,
      dx: press.x - rect.left,
      dy: press.y - rect.top,
      x: press.x,
      y: press.y,
      from: indexOf(card),
      next: card.nextElementSibling,
      raf: requestAnimationFrame(scrollTick),
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', hitTest, { passive: true });
  }

  function follow() {
    drag.ghost.style.transform =
      `translate3d(${drag.x - drag.dx}px, ${drag.y - drag.dy}px, 0) rotate(2deg)`;
  }

  /** Moves the slot next to whichever card the pointer is over. */
  function hitTest() {
    if (!drag) return;
    // The ghost has pointer-events: none, so this sees what lies under it.
    const over = cardOf(document.elementFromPoint(drag.x, drag.y));
    // A card still sliding away from the last swap would sit under the
    // pointer for a few frames and swap straight back: ignore it until it lands.
    if (!over || over === drag.card || isSliding(over)) return;

    const cards = [...container.children];
    const before = rects(cards);
    const scrolled = scrollOffsets(drag.card);
    if (cards.indexOf(over) > cards.indexOf(drag.card)) over.after(drag.card);
    else over.before(drag.card);
    restoreScroll(scrolled);
    flip(before, drag.card);
  }

  function scrollTick() {
    if (!drag) return;
    const h = window.innerHeight;
    let v = 0;
    if (drag.y < EDGE) v = -MAX_SPEED * (1 - drag.y / EDGE);
    else if (drag.y > h - EDGE) v = MAX_SPEED * (1 - (h - drag.y) / EDGE);
    v = Math.round(Math.max(-MAX_SPEED, Math.min(MAX_SPEED, v)));
    if (v) window.scrollBy(0, v); // the scroll listener re-runs hitTest
    drag.raf = requestAnimationFrame(scrollTick);
  }

  function end(commit) {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    press = null;
    if (!drag) return; // a plain click: nothing moved

    const d = drag;
    drag = null;
    cancelAnimationFrame(d.raf);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('scroll', hitTest);
    document.documentElement.classList.remove('is-sorting');
    swallowNextClick();

    if (d.card.parentElement !== container) {
      // The grid was rebuilt under the drag; there is nothing left to put back.
      d.ghost.remove();
      return;
    }
    if (!commit) {
      const before = rects([...container.children]);
      const scrolled = scrollOffsets(d.card);
      if (d.next && d.next.parentElement === container) container.insertBefore(d.card, d.next);
      else container.appendChild(d.card);
      restoreScroll(scrolled);
      flip(before, d.card);
    }
    settle(d);

    const to = indexOf(d.card);
    if (commit && to !== d.from) onDrop(d.card, to);
  }

  /** Glides the ghost into the slot, then hands over to the real card. */
  function settle({ card, ghost }) {
    const done = () => {
      ghost.remove();
      card.classList.remove('is-drag-source');
    };
    if (reducedMotion()) return done();
    const slot = card.getBoundingClientRect();
    const anim = ghost.animate(
      [
        { transform: ghost.style.transform },
        { transform: `translate3d(${slot.left}px, ${slot.top}px, 0) rotate(0deg)` },
      ],
      { duration: 160, easing: EASE, fill: 'forwards' },
    );
    anim.onfinish = done;
    anim.oncancel = done;
  }

  function indexOf(card) {
    return [...container.children].indexOf(card);
  }
}

// ------------------------------------------------------------------ helpers

/**
 * Moving a node in the DOM resets every scroll position inside it; a card
 * whose step list was scrolled would land back at the top.
 */
function scrollOffsets(card) {
  return [...card.querySelectorAll('*')]
    .filter((n) => n.scrollTop || n.scrollLeft)
    .map((n) => [n, n.scrollTop, n.scrollLeft]);
}

function restoreScroll(offsets) {
  offsets.forEach(([n, top, left]) => {
    n.scrollTop = top;
    n.scrollLeft = left;
  });
}

function rects(cards) {
  return new Map(cards.map((c) => [c, c.getBoundingClientRect()]));
}

/**
 * FLIP: every card that changed place starts from where it was painted and
 * slides to its new slot. `skip` (the empty slot) just jumps.
 */
function flip(before, skip) {
  if (reducedMotion()) return;
  before.forEach((was, card) => {
    if (card === skip) return;
    // Measure the layout position, not where a previous slide had got to.
    card.getAnimations().forEach((a) => {
      if (a.id === FLIP_ID) a.cancel();
    });
    const now = card.getBoundingClientRect();
    const dx = was.left - now.left;
    const dy = was.top - now.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    card.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
      { duration: FLIP_MS, easing: EASE, id: FLIP_ID },
    );
  });
}

function isSliding(card) {
  return card.getAnimations().some((a) => a.id === FLIP_ID && a.playState === 'running');
}

function reducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Releasing the pointer can still fire a click on whatever it lands on; after
 * a drag that click was never meant.
 */
function swallowNextClick() {
  const stop = (e) => {
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', stop, true), 0);
}
