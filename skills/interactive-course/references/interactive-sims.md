# Interactive simulations — the `sim` block

A `sim` block is a diagram the reader can **play, step, tune or click**. It is
built on `shared/js/sims/core.js` and rendered by `shared/js/renderers/sim.js`,
so any course can use it. Working examples:

- `courses/_template/sims/queue.js`: the smallest complete one, to copy;
- `courses/_template/content/01-sample-chapter.js`: how a chapter imports and places a simulation.

## When to use one, and when not to

Use a `sim` **only when it is needed**: most diagrams stay static `svg` blocks.
A simulation earns its place when **one of these is true**:

| Situation | Example | Kind |
|---|---|---|
| The concept unfolds **over time**, and the order of events is the lesson | goroutines handed to threads, a GC cycle, a graceful shutdown, a trace crossing services | animated |
| A **setting changes the outcome**, and the reader learns by trying values | pool size vs. wait time, workers vs. queue, retries with or without jitter, token-bucket rate | tunable (animated + `extra`) |
| A diagram has **many parts that each need a paragraph**, and showing them all at once would bury the reader | package layout, error chain → HTTP status, test pyramid | clickable (`animated: false`) |

Do **not** use one when:

- a fixed picture says it all (architecture overview, layers, a roadmap): use `svg`;
- the "animation" would just reveal boxes one by one with nothing to decide or observe;
- the chapter already has one: keep it rare — **usually one per chapter, on the hardest idea**; two or three only in a dense chapter where each one teaches something the others don't;
- the subject is not dynamic (history, vocabulary, definitions).

Rule of thumb: if you cannot write the sentence *"Press Play and watch X happen"*
or *"Move Y and see Z change"*, it is an `svg`.

## Honesty rules

- A simulation is a **model**, not the real system. The block shows a tag
  (default `t('sim_tag')`, e.g. "Simulation — simplified model"). For code
  topics, say what is simulated: `tag: 'Simulation JS, pas du Go réel'`.
- Numbers must be **consistent with the text**: if the prose says "jitter
  spreads retries", the run must show it. A random run that contradicts the
  lesson is a bug. Use a seeded PRNG and say so in the legend
  ("pseudo-random draw, replayed identically").
- Facts drawn from a spec or docs (limits, defaults, status codes) follow the
  same verification rules as the prose.

## File layout

```
courses/<slug>/
  sims/
    concurrency.js   ← several sims per file is fine, grouped by theme
  content/
    02-channels.js   ← imports what it shows
```

```js
// courses/<slug>/sims/concurrency.js
import * as SIM from '../../../shared/js/sims/core.js';

export const simPool = SIM.defineSim('pool', (host) => {
  SIM.createSim(host, { /* options below */ });
});
```

```js
// courses/<slug>/content/02-channels.js
import { simPool } from '../sims/concurrency.js';

export default {
  id: 'channels',
  blocks: [
    { type: 'sim', sim: simPool, tag: 'Simulation JS, pas du Go réel', caption: 'Optional figcaption (inline HTML).' },
  ],
};
```

`defineSim()` is **pure**: it touches no DOM at import time. Keep it that way,
because `scripts/validate-courses.mjs` imports every chapter in Node. Put all DOM
work inside `mount`.

Import helpers explicitly (`SIM.box`, or `const { box, text, clickable } = SIM;`).
A helper you call but never imported only fails **when the sim mounts**: the
page shows "Simulation … indisponible" and nothing else complains. Run the browser check below when its prerequisites are available; otherwise
report it as not executed and inspect the simulation manually.

## `createSim(host, options)`

| Option | Required | Meaning |
|---|---|---|
| `name` | yes | Unique in the course (the validator rejects duplicates). Same string as `defineSim`. |
| `title` | yes | Header text and the SVG `<title>`. |
| `desc` | yes | A full sentence for screen readers: what is drawn and what changes. |
| `w`, `h` | yes | SVG `viewBox`; the SVG scales to the column width. Keep `w` ≤ ~760 (×200–360 high). On phones the drawing keeps a 560 px minimum and scrolls sideways, so keep SVG text short and put explanations in `caption`. |
| `init()` | yes | Returns the initial state (a plain object). Called on load and on every reset. |
| `step(s)` | animated only | Mutates `s` by one tick. **Return `false` when finished**, which disables Play/Step. Omit it for `animated: false`. |
| `render(svg, g, s)` | yes | Draws state `s` into layer `g` (cleared before each call). |
| `caption(s)` | yes | HTML explaining **what is happening now**. It is the `aria-live` region: the text alone must carry the lesson. |
| `metrics(s)` | no | HTML counters (requests served, peak, wait time…). |
| `legend` | yes | HTML: what each style means. Colour never carries meaning alone. |
| `extra(controls, api)` | no | Adds sliders, toggles, scenario buttons. |
| `animated` | no | `false` for a clickable static diagram (no Play/Step/Reset). |
| `baseMs` | no | Milliseconds between steps at 1× (default 900). |

It returns an `api`: `reset()`, `play()`, `stop()`, `step()`, `redraw()`,
`get()` (current state), `isFinished()`.

### Drawing helpers

- `box(g, x, y, w, h, cls, label?, sub?, rx?)`, `text(g, x, y, str, cls, anchor?)`,
  `line(g, x1, y1, x2, y2, cls?)`, `arrow(svg, g, x1, y1, x2, y2, cls?)`,
  `arrowHead(svg)` (value for `'marker-end'` on your own `path`/`polyline`), and
  `S(tag, attrs)` for any other SVG element.
- **Style classes** (theme-aware, defined in `shared/css/components/sim.css`):
  - boxes: `s-box` (thin neutral), `s-zone` (background area), `s-ok`
    (**thick** solid), `s-info` (**thin** solid), `s-err` (dashed), `s-warn`
    (dotted), `s-idle` (thin dashes);
  - text: `s-text`, `s-small`, `s-muted`, `s-title`;
  - other: `s-line`, `s-arrow`, `s-hl` (selection ring), `s-marker`.

  The states differ by **stroke pattern or weight as well as colour**, so
  name that in the legend ("cadre épais : terminée", never "vert : terminée")
  and the meaning survives colour blindness and greyscale. Adding a glyph to
  the label (▶ ✔ ✘ ⏸ ●) makes it stronger still. Do not write raw colours.
  If you must, use only tokens from `shared/css/tokens.css`.
- Controls for `extra`:
  - `slider(controls, label, min, max, step, value, fmt, onChange)`
  - `toggle(controls, label, checked, onChange)`
  - `button(controls, label, onClick)`

  The usual pattern is to change a captured variable and then call
  `api.reset()`.

### Clickable diagrams

```js
const grp = SIM.clickable(g, label, isSelected, () => {
  s.sel = id;
  api.redraw();
  SIM.focusAfterRender(svg, label); // keep keyboard focus after the redraw
});
SIM.box(grp, x, y, w, h, 's-box', title); // a visible border: s-box, not s-zone
if (isSelected) grp.appendChild(SIM.S('rect', { x: x - 3, y: y - 3, width: w + 6, height: h + 6, rx: 9, class: 's-hl' }));
```

`clickable` adds `role="button"`, `tabindex="0"`, `aria-pressed` and
Enter/Space handling. `caption(s)` shows the paragraph for the selected part.
Start with one part selected, so the caption is never empty.

## Accessibility checklist (the engine does the starred items)

- ★ SVG has `<title>` and `<desc>`, and `role="img"` (or `role="group"` when it holds clickable parts, so screen readers can reach them); controls are real `<button>`,
  `<input>` and `<select>` elements with labels.
- ★ No autoplay. Play is opt-in, and a sim pauses when scrolled off-screen.
- ★ The caption is announced (`aria-live`) on Step, Reset and when playback
  stops, not on every tick of Play. Button glyphs are hidden from screen readers.
- ★ Keyboard focus on a clickable part draws a ring in `--accent-text`.
- ★ `prefers-reduced-motion`: Play still works on request, and a note points
  to Step.
- The `caption` explains every state in words; the `legend` names every
  style; text contrast holds in **both** themes (check light and dark).
- Clickable parts have a meaningful `label` (it is the `aria-label`).

## Code blocks: `run` and `output`

Both fields are optional on a single `code` block, and on each tab:

```js
{
  type: 'code', lang: 'go', filename: 'main.go', code: '…',
  run: { href: 'https://go.dev/play/p/XXXX', label: '▶ Go Playground' },
  output: { text: 'GOMAXPROCS = 8\n…', label: 'Sortie obtenue sur le Go Playground (go1.27.4)' },
}
```

The output must be **real**: run the snippet and paste what it printed. Name
where it ran in `label`, because timings and core counts differ between
machines.

## Verify before delivering

1. `node scripts/validate-courses.mjs <slug>`: block shape, unique names.
2. `node scripts/check-sims.mjs <slug>` (optional development dependency: Playwright and Chromium): opens the course
   in Chromium (each language for a bilingual course), checks that as many
   sims render as there are `sim` blocks in the sources, steps each one to the
   end (within 500 steps), presses Enter on every clickable part, and fails on
   any JS error, HTTP error, empty `desc`, missing legend or empty caption.
3. Look at each sim in **light and dark** themes, and at 390 px width.
