---
name: interactive-course
description: 'Create or maintain interactive courses on any subject, or a static course platform with a catalogue, learning paths and local progress. Use for course, lesson, tutorial and learning-platform creation requests. Ships a reusable HTML/CSS/JavaScript engine, typed content blocks and templates.'
---

# Interactive course

Generate a course on the requested subject, or a platform containing several
courses. Replicate the teaching method, never the source site's subjects or
project. The learner may choose a running project, ask the agent to propose one,
or omit it. Adapt examples and analogies to the subject and audience.

The output is a static website: no build step or runtime JavaScript dependencies,
and no server account system. Progress and personal lists stay in the reader's
browser. Serve over HTTP; ES modules do not run over `file://`.

## Establish the scope

Use the context already provided. Ask only for missing information that changes
the result: audience, current knowledge, goal, language, and standalone course
versus platform. Use the host's question tool when available, plain chat otherwise.

For a new course, present the chapter outline with a short learning outcome per
chapter before writing content. Obtain approval unless the user already approved
the outline or explicitly authorized you to proceed. Preserve a requested short
lesson's scope; do not automatically expand it into a zero-to-expert bootcamp.

Read `site/config.js` when a site exists. If it declares an `authoringProfile`,
read that project-local profile and follow its applicable conventions. For teaching
structure, analogies, projects, resources and quizzes, read
[references/course-design.md](references/course-design.md); these are adaptable
defaults unless the project or user makes a rule mandatory.

## Install into a consumer project

The distributed skill contains `shared/`, `site/`, `courses/_template/`, a Git
Basics example, `scripts/`, platform HTML pages and `engine.version.json`.
Paths below are relative to the consumer project, not the installed skill.

1. Inspect the destination before copying. If it already has an engine, read its
   `engine.version.json` and configuration. Do not equate any folder named
   `shared/` with a compatible installation, and do not overwrite user files.
2. For a fresh project copy the bundled `shared/`, `site/`,
   `courses/_template/`, `scripts/`, `engine.version.json` and `LICENSE` into
   the project root. Copy the example only when useful.
3. Give this site its own stable `site/config.js` `storageNamespace`. Distinct
   sites on the same origin must use different values. Keep
   `migrateLegacyStorage: false` on new sites.
4. **Standalone:** set `catalogue: null`, `lists: false`, `openGraph: false`.
   No platform HTML pages are required. Open `courses/<slug>/index.html`.
5. **Platform:** also copy the five bundled root pages (`index.html`,
   `courses.html`, `paths.html`, `lists.html`, `dashboard.html`), set
   `catalogue: 'courses.html'` and `lists: true`. Replace example entries in
   `site/courses.js` and `site/paths.js` with the user's courses and paths.

The default fonts use local system fallbacks. Loading an external font stylesheet
is optional through `site/config.js` `fontStylesheet`. Projects, labels, public
URL and site-specific validation also belong in `site/`, never in `shared/`.
For configuration and updates read [references/distribution.md](references/distribution.md).

## Author content

Read [references/content-schema.md](references/content-schema.md) before writing
chapter data. Copy `courses/_template/` to `courses/<slug>/`. Keep that depth:
the shell loads `../../shared/`. Set the HTML title, metadata (`slug`, `title`,
`lang`, `duration`, `lastUpdated`) and ordered chapter imports.

Write chapters as JavaScript data objects with typed blocks. Minimal trusted
inline HTML is supported; do not build whole chapter interfaces in HTML strings.
The common block examples live in `courses/_template/content/`.

- Use `explanation`, `analogy`, `worked-example`, `comparison-table`, `quote`,
  `side-by-side`, `quiz`, `takeaways` and `resources` across subjects.
- Use `code` and `exercise` when the subject needs code or practice.
- For diagrams read [references/svg-diagrams.md](references/svg-diagrams.md).
  Use theme tokens that exist, descriptive labels and phone-readable dimensions.
- Use `sim` only when time, adjustable settings or exploration teach something
  a static diagram cannot. Read [references/interactive-sims.md](references/interactive-sims.md).
- Running-project and cloud-specific blocks are described in
  [references/specialized-blocks.md](references/specialized-blocks.md).

Verify current technical documentation and volatile facts before teaching them.
Use Context7 when available for library/API documentation and official sources
for release lifecycles, pricing and other changing facts. Record a technical
course's taught versions in `versions.json` (see course-design.md).

For multilingual courses keep stable chapter IDs and semantic quiz option order.
Use the existing EN/FR loader where appropriate. A new UI language requires a
dictionary and registration in `shared/js/i18n.js` and `shared/js/lang.js`;
creating a strings file alone is insufficient.

For a platform, register metadata in `site/courses.js` and relevant paths in
`site/paths.js`. New subjects/topics need matching controls in `courses.html`.
When changing chapters, update the introduction plan, closing roadmap/recap,
config, catalogue counts/duration and cross-links together.

## Validate and deliver

Core authoring checks use Node, with no npm installation:

```sh
node scripts/validate-courses.mjs <slug>
node scripts/test-portability.mjs
```

Also run the full validator for platform-wide catalogue/path changes. Inspect the
course through an HTTP server in a browser: navigation, progress, quiz answers,
copy buttons, tabs, exercises and simulations, dark/light themes and phone width.
An independent reviewer is useful for substantial courses when delegation is
available and authorized. If unavailable, perform a distinct review pass and
report that independent review was not executed.

Optional development checks, with explicit prerequisites:

- `check-sims.mjs`: Playwright + Chromium. Missing tools are reported as skipped;
  they do not prove the simulation passed. `--require-browser` makes CI fail if absent.
- `check-links.mjs` and `check-freshness.mjs`: network access. Run when relevant;
  do not call offline checks proof of current links or releases.
- `build-og.mjs`: optional share previews; requires a public URL, Chrome/Chromium
  and a JPEG converter. Enable `openGraph` only when that workflow is configured.
- `validate-courses.mjs --snippets`: extra language tooling may be required.

Report which checks ran, meaningful limitations, the files produced and the
course/platform entry URL. Do not publish or install global tools unless requested.

## Extend the engine

Read [references/architecture.md](references/architecture.md). Add a renderer,
register it, import its component stylesheet, and extend schema validation and
documentation. Prefer an existing `sim` for a new interactive diagram rather
than a new block type. Keep data modules importable without a browser DOM.
