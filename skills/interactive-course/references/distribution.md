# Configuration and updates

`shared/` contains the rendering engine. `site/` and `courses/` belong to the
consumer. Keep configuration out of the engine so updating it cannot erase a
catalogue, a learning path or a course.

## Site settings

- `storageNamespace`: unique stable identifier for this platform. Separate
  platforms under the same web origin must choose different values.
- `migrateLegacyStorage`: false on new sites. True is only for the original site
  adopting its own unprefixed keys; otherwise it can adopt another site's data.
- `catalogue`: site-root-relative catalogue path, or null for a standalone course.
- `lists`: enable personal list buttons. Set false when no platform is generated.
- `publicUrl`: final deployment URL, including a subpath such as `/academy`.
- `openGraph`: require generated share metadata/images when true.
- `fontStylesheet`: optional external stylesheet URL. Null uses system fallbacks.
- `projects`, `featuredProject`: optional project reference links and home feature.
- `strings`: language-keyed overrides for branding and project copy.
- `projectValidator`: optional site-root-relative Node module exporting
  `validateProject({ project, runningProject, chapterOrder, byBase, sources, report })`.
  It is consumer-owned; the core validator checks the block schemas on its own.

Configure a different running project, or leave `projects: {}`. A running project
is a pedagogical choice, not a prerequisite for courses or platforms.

## Updating an existing consumer

1. Read both `engine.version.json` files and back up or commit the consumer.
2. Compare the old engine against local engine edits. Merge custom renderers
   rather than silently deleting them. Resolve any version migration first.
3. Replace only the agreed engine files in `shared/`, and update the version file.
   Review tool updates under `scripts/` separately.
4. Preserve `site/`, root platform pages and every course. New templates are
   examples for future courses; do not copy them over existing content.
5. Run structure checks and browse at least one existing course and catalogue.

## Maintainer export

My-courses is the upstream development source. The public skill is an assembled
artifact, never an independently patched engine. No source-site courses, site
configuration, project contracts or local editorial profile are exported.

```sh
node scripts/export-interactive-course.mjs --output /tmp/interactive-course
node scripts/check-interactive-course-bundle.mjs /tmp/interactive-course
node scripts/export-interactive-course.mjs --check /path/to/installed/bundle
```

The output directory must be absent or empty. `--check` is read-only and detects
differences from the current source, not a broken released version. Each release
records its source commit and a content hash. Source commits can advance while a
release remains pinned to an earlier revision.

Core Node checks are separate from optional browser and network tools. A missing
browser dependency is an explicit skip, never a successful browser check.
