# Content schema


### `course.config.js`

```js
import intro from './content/00-intro.js';
import chapter1 from './content/01-…js';
// …
import closing from './content/99-where-to-go.js';

export default {
  slug: 'docker',                  // required, matches folder name
  title: 'Docker — Crash Course',  // required
  lang: 'en',                      // required, matches a file in shared/strings/
  duration: '~3 hours',            // optional, displayed in sidebar footer
  lastUpdated: '2026-07-24',       // required, ISO date shown in the sidebar
  theme: {                         // optional, overrides --accent / --secondary
    accent: '#6366f1',
    secondary: '#22d3ee',
  },
  glossary: {                      // optional, extends shared acronym tooltips
    HCL: {
      en: 'HashiCorp Configuration Language, used by tools such as Terraform.',
      fr: 'HashiCorp Configuration Language, utilisé par des outils comme Terraform.',
    },
  },
  chapters: [intro, chapter1, /* … */, closing],
};
```

The shared engine automatically adds a small SVG info tooltip to the first known acronym occurrence per chapter. Define acronyms on first use in prose when it reads naturally, and add missing acronyms to `config.glossary` with short `en`/`fr` definitions so future readers can hover or focus the marker.

**Optional: chapter groups (collapsible sidebar sections).** For courses with many chapters that fall into clear themes (e.g., one group per cloud provider, one group per topic family), you can wrap chapters in groups. The sidebar then shows each group as a collapsible section (default expanded) while content flows linearly and chapter numbering stays continuous.

```js
chapters: [
  intro,                                              // flat top-level chapter
  { group: 'Foundations', icon: '🌍',
    chapters: [foundations1, foundations2] },         // collapsible group
  { group: 'AWS', icon: '🟧',
    chapters: [aws1, aws2, aws3] },
  recap,                                              // flat top-level
  closing,
]
```

Groups are pure UI grouping — they don't affect prev/next nav, scroll-spy, progress, or chapter ids. Use them when the course has 12+ chapters and a clear hierarchical structure helps readers; skip them for short courses.

**Bilingual / multilingual courses (function-form config).** The larger zero-to-expert courses in this repo (e.g. one course offered in English and French) ship in **multiple languages from one folder**. Instead of the static object above, `course.config.js` default-exports an **async function of `lang`** that loads the right-language content files and returns localized metadata:

```js
import { makeChapterLoader } from '../../shared/js/course-loader.js';

const GROUP_LABELS = {
  foundations: { en: 'Foundations & Bridge', fr: 'Fondations & passerelle' },
  // …one entry per group, per language
};

export default async function (lang) {
  const load = makeChapterLoader(import.meta.url, lang); // imports content/<name>.<lang>.js, falls back to the other lang
  const t = (k) => GROUP_LABELS[k][lang] || GROUP_LABELS[k].en;
  const [intro, ch1, /* … */ closing] = await Promise.all([
    load('00-intro'), load('01-…'), /* … */ load('99-where-to-go'),
  ]);
  return {
    slug: 'my-course',
    title:    { en: '…', fr: '…' },              // localized object, not a string
    duration: { en: '~12 hours', fr: '~12 heures' },
    lastUpdated: '2026-07-24',
    theme: { accent: '#10b981', secondary: '#22d3ee' },
    chapters: [ intro, { group: t('foundations'), icon: '🧭', chapters: [ch1 /* … */] }, closing ],
  };
}
```

- **One content file per language per chapter:** `content/NN-slug.en.js` and `content/NN-slug.fr.js`, each `export default { id, eyebrow, title, intro, blocks }`. The `id` is identical across languages; `title`, `intro`, `eyebrow`, and all prose are translated — **translate the layer-name `eyebrow` too** (Foundations→Fondations, Core Mechanics→Mécanique de base, Idioms & Best Practices→Idiomes & bonnes pratiques, Expert Patterns→Patterns experts, Closing chapter→Chapitre de clôture).
- **Structural parity is mandatory:** every `.en`/`.fr` pair must be **block-for-block identical** — same block types in the same order, same number of quiz questions, and **identical `correct` indices AND identical option ordering** (the option at index `i` must mean the same thing in both languages). Translate text only; never add, drop, or reorder blocks or options in just one language. Code blocks are identical except for translated comments.
- The loader falls back to the other language when a file is missing, so a half-translated course silently shows English — **never create a `.fr` that is just the English strings or placeholder text.** If you cannot translate a chapter properly in the current turn, leave the `.fr.js` absent and let the fallback be honest; a copied "translation" is worse than no translation because it masks the missing work and defeats validation.
- **Verify parity with an automated check, not by eye.** Load every `.en`/`.fr` pair in Node and assert equal block-type sequences and equal quiz `correct` arrays; also tally the global distribution of `correct` indices (it should be spread, not ~60% on one option). This is the reliable way to catch drift across a 20+ chapter bilingual course — make it part of the subagent validation pass.

### Chapter

```js
export default {
  id: 'containers',          // required, unique per course, used as DOM id + scroll-spy target
  eyebrow: 'Foundations',    // optional, small uppercase label above the title
  title: 'What is a container?',  // required
  intro: 'A short prose intro paragraph.', // optional; string OR { html: '…' }
  blocks: [ /* see block types below */ ],  // required
};
```

### Block types (the only blocks the renderer knows)

Use these exact `type` strings. The renderer is registered in `shared/js/renderers/index.js`. To add a new type, drop a renderer file there and register it.

| `type`              | Required fields                                       | Use for                                          |
|---------------------|-------------------------------------------------------|--------------------------------------------------|
| `explanation`       | `html` *or* `text`                                    | Free prose — paragraphs, lists, inline `<code>`  |
| `analogy`           | `text` *or* `html`; optional `icon`, `label`          | The everyday-life metaphor that opens a concept  |
| `svg` / `diagram`   | `svg` (inline markup) *or* `src`; `label`; `caption?` | Inline SVG diagrams (preferred) or external img  |
| `cloud-hierarchy`   | `label`, `views: [{id, title, intro?, selected?, root: Node, attachments?: [{kind: 'identity'\|'billing', title, text, targets: [nodeId]}]}]`, `caption?`; `Node = {id, kind, name, role, definition?, example?, tone?, children?}` | An explorable containment hierarchy (cloud org → account → resource): nested boxes that reflow on phones, one tab per view, details on click. Use instead of an SVG tree when the levels need explaining |
| `tech-sheet`        | `image`, `title?`, `facts?: [{label, value}]`, `env?: [{name, value? \| default?, role, required?}]`, `note?` (at least `facts` or `env`) | How to run a published container image without reading its code: ports, commands, probes, environment variables. Values are inline HTML |
| `cost-sheet`        | `resources: [{name, price, note?}]`, `estimate`, `teardown: [step]`, `title?`, `offer?`, `region?`, `ifForgotten?`, `check?`, `source?: {href (https), label}` | Mandatory on every hands-on that creates billable resources: what is billed, the cost for the chapter, what keeps running if the reader walks away, and how to tear it down |
| `code`              | `lang` + `code`, *or* `tabs: [{name, lang, code, filename?}]`; optional `filename`, `run: {href, label?}`, `output: {text, label?}` (on the block or on each tab) | Code (single or tabbed variants). `run` adds a ▶ link (e.g. Go Playground); `output` shows what the snippet **really** printed, with where it ran in `label` |
| `sim`               | `sim` (object from `defineSim()` in `courses/<slug>/sims/*.js`); `tag?`, `caption?` | An interactive diagram the reader plays, steps, tunes or clicks. **Only when needed** — see below and [`interactive-sims.md`](interactive-sims.md) |
| `comparison-table`  | `headers: string[]`, `rows: any[][]`                  | Map new concept ↔ known concept                  |
| `worked-example`    | `title?`, `steps: (string \| {text, cue?})[]`         | Step-by-step solutions for non-code topics       |
| `side-by-side`      | `left: {title?, html}`, `right: {title?, html}`       | Before/after, language A/B, raw/interpretation   |
| `quote`             | `text`, `attribution?`                                | Literature, philosophy, history passages         |
| `quiz`              | `questions: [{q, options[], correct, explanation?}]`, `title?` | Per-chapter MCQs (3–5) and final recap (8–12) |
| `takeaways`         | `items: string[]`                                     | The 3 bullets ending each chapter                |
| `resources`         | `groups: [{title, items: [{href, label, note}]}]`     | External links, grouped — see "End-of-Chapter Resources" |
| `advanced-topics`   | `items: [{title, what, why?}]`                        | Closing chapter — topics not covered             |
| `next-projects`     | `items: [{title, description?, difficulty, reinforces?}]`, `difficulty: 'easy'\|'intermediate'\|'challenging'` | Closing chapter — practice ideas |
| `prerequisites`     | `items: string[]` *or* `html` *or* `text`; optional `label` | A "🎒 Prerequisites" note at the top of a chapter |
| `wall` | `symptom` (HTML) or `text`; optional `milestone`, `knownStack`, `known`, `endpoint`, `unlocks[]` | Show a concrete problem in a running project |
| `project-step` | `title`, `tasks[]`, `doneWhen[]`; optional `milestone`, `startsFrom`, `goal`, `endpoints[]`, `checkpoint` | Build and verify the next project increment |
| `exercise`          | `title`, `solution: {lang, code} \| {tabs}`; optional `duration`, `goal` (html), `tasks[]`, `starter`, `expected` (plain text), `hints[]`, `explanation` (html or string[]) | A hands-on lab (TP): brief, starter code, expected output, hints and solution hidden behind `<details>` toggles |

The `_template` course demonstrates common blocks, including one simulation. For specialized blocks read [specialized-blocks.md](specialized-blocks.md).

**Interactive diagrams (`sim`), only when needed.** Most diagrams stay static `svg` blocks. Reach for a `sim` only when the idea **unfolds over time** (scheduler, GC cycle, graceful shutdown, a trace), when **a setting changes the outcome** and trying values is the lesson (pool size, workers vs. queue, retry jitter, rate limit), or when a diagram has **many parts that each need a paragraph** (clickable layout). If you cannot write *"Press Play and watch X happen"* or *"Move Y and see Z change"*, it is an `svg`. Keep them rare: usually one per chapter, on the hardest idea. A sim is a model: it carries a tag saying so, its numbers must agree with the prose (seeded randomness, never a run that contradicts the lesson), and every state is explained in words in its `caption`. **Read [`interactive-sims.md`](interactive-sims.md) before writing one**, start from `courses/_template/sims/queue.js`, and run `node scripts/check-sims.mjs <slug>` before delivering.

**HTML strings:** fields ending in `html` accept trusted HTML. Keep markup minimal — most cases need only `<p>`, `<strong>`, `<em>`, `<code>`, lists, and the occasional `<a>`. Don't embed full block UIs inside `html` — use the proper block type instead.

**Inline SVGs:** include `viewBox` for responsiveness. The `svg` renderer adds `role="img"` automatically; pass a `label` so it gets `aria-label`. Maintain WCAG AA contrast and never use white-on-green or red-on-green text. **For visual style — colored boxes, arrows, swimlanes, onion layers, roadmaps — read [`svg-diagrams.md`](svg-diagrams.md) before authoring a diagram.** Default to coloring boxes with theme tokens (`var(--accent)`, `var(--secondary)`, `var(--success)`, `var(--warning)`, `var(--danger)`, `var(--pink)`) rather than `currentColor` — token colors switch with the theme automatically and look polished; pure `currentColor` reads as a flat wireframe. **Only use CSS variables that actually exist in `shared/css/tokens.css`** (check before using anything beyond the six above — e.g. background fills are `var(--bg-card)` / `var(--bg-hover)`; there is no `--bg-subtle`). An undefined variable silently falls back to black and breaks the light theme.
