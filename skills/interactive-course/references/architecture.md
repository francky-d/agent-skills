# Architecture (current)

The architecture lives in actual code, not docs. When authoring a course:

- **Block types & renderers** → `shared/js/renderers/index.js` (registry) and the sibling files in that folder.
- **Interactive simulations** → `shared/js/sims/core.js` (engine: `defineSim`, `createSim`, drawing helpers), rendered by `shared/js/renderers/sim.js`, styled by `shared/css/components/sim.css`; per-course sims live in `courses/<slug>/sims/`. Guide: `references/interactive-sims.md`. Browser check: `scripts/check-sims.mjs`.
- **CSS / theming** → `shared/css/index.css` imports tokens, layout, components.
- **Course shell** → `courses/_template/index.html` + `course.config.js`.
- **Common block examples** → `courses/_template/content/01-sample-chapter.js`.

For the authoring workflow and block schema reference, see `../SKILL.md`.

> The previous version of this file documented a single-file HTML architecture that the project moved away from. If you need to migrate an old single-file course (e.g., the legacy `*.html` files at the repo root), port its chapters into the new data-driven structure described in SKILL.md.

- **Consumer-owned data and settings** → `site/config.js`, `site/courses.js`, `site/paths.js`. Engine updates preserve this directory.
