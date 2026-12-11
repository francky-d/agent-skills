# Course design defaults

### Build for Absolute Beginners by Default
Unless the assessment proves otherwise, write as if the reader has **never encountered the subject before**:
- Define every term the first time you use it. No unexplained jargon.
- Never assume the reader knows what a related concept "is" — give a one-line plain-language definition first.
- Use analogies from everyday life (kitchens, houses, sports, traffic, money, relationships) before reaching for technical analogies.
- Show, don't just tell. The first appearance of any new idea comes with a concrete example or visual.

If the assessment shows the learner is past the absolute-beginner stage, you can compress the basics — but never skip them entirely; make them a quick "Refresher" panel they can scan or skip.

### The Zero-to-Expert Pareto Path
Pareto here is a **trajectory**, not a shortcut. The course must identify the 20% of concepts, idioms, and best practices that genuinely take a learner from zero to expert-level competence on the subject — not the 20% that produces a superficial overview. Test for vital-few inclusion: *"Without this, can someone be considered proficient by a senior practitioner? Without this, will they ship something embarrassing?"* If yes, it stays in the main flow. If no, it goes to the closing chapter's "Advanced topics not covered". The aim is a learner who, after finishing, can build, decide, and reason at a level a senior peer would respect — not one who has heard every term once.

### Progression Layers (Required Structure)
Order chapters as a deliberate climb through four layers. For a comprehensive zero-to-expert course, cover all four — though chapter count per layer scales with topic depth.

1. **Foundations** — what the thing *is*, the mental model, the vocabulary. Usually 1–2 chapters after the intro. Goal: the learner can read intermediate material without feeling lost.
2. **Core Mechanics** — the day-to-day operations: the 5–8 things a practitioner actually does most of the time. Usually 2–4 chapters. Goal: the learner can do a realistic task end-to-end.
3. **Idioms & Best Practices** — community conventions, idiomatic style, the "right way" vs the "naive way", anti-patterns, performance and security defaults, code-review nits. Usually 1–2 chapters (mandatory for languages/frameworks/tools — see below). Goal: the learner writes/does things the way a senior peer would.
4. **Expert Patterns & Pitfalls** — the patterns that separate journeymen from experts: trade-offs, when-to-break-the-rule, gotchas earned from production scars, edge cases real teams hit. Usually 1–2 chapters. Goal: the learner can navigate ambiguity, not just follow recipes.

Set each chapter's `eyebrow:` field to its layer name ("Foundations", "Core Mechanics", "Idioms & Best Practices", "Expert Patterns") so the sidebar telegraphs the progression. For 12+ chapter courses, prefer the chapter-groups form in `course.config.js` with one group per layer.

### The "Bridge from a Known Stack" Archetype (zero-to-expert for working practitioners)
A high-value, repeatable shape of the zero-to-expert path: the reader is **already proficient in an analogous stack** and wants to become expert in a new one — a Laravel/PHP dev learning Django or NestJS, a React dev learning Vue, a Postgres dev learning Mongo. Don't treat them as raw beginners, but don't assume they know the new language either. The method:

- **Assume zero on the new *language and runtime*, and teach it from the one they already know.** When the target framework runs on a language the reader lacks (Django→Python, NestJS→TypeScript/Node), the Foundations layer includes 1–2 chapters that teach *that language, bridged from theirs* — Python-from-PHP, TS-from-PHP — mapping each construct (`$arr` → `list`/`dict`, `$this` → `self`, `try/catch` → `try/except`). **Never list the new language as a prerequisite** — teaching it from the familiar one is the whole point.
- **Open with a master mapping table** in the intro chapter: three columns — *"In {known} you reach for…" / "…in {new} it becomes" / "Chapter"* — covering the concepts the course will rebuild. Then **every chapter opens by pointing at one row**: "you know the left column; here is the right." Transfer of existing expertise becomes the engine of the course, and almost nothing feels conceptually new — only the spelling changes.
- **One running project that gains exactly one real layer per chapter.** Not disconnected snippets — a single app the reader would recognise from their day job (a task API, a blog API) that accretes auth → persistence → events → queues → real-time → cache → tests → deploy. By the closing chapter it is production-grade and explicitly "not a toy."
- **Pull the senior 20% into the main flow, not the appendix.** Apply the vital-few test as: *"does this separate someone who built a tutorial from someone who shipped to real users?"* If yes, it is a chapter — events/signals, background jobs/queues, real-time, caching, API versioning, request lifecycle, testing, and deployment belong in the climb. The closing chapter's "advanced topics" is then reserved for genuinely specialised tools you reach for only when a specific need appears (GraphQL, multi-tenancy, observability, alternative transports).
- **Groups map to the build; eyebrows map to the four layers.** The sidebar groups read as the stages of building the project (e.g. Foundations & Bridge → The Core → Auth → Async & Real-Time → Production), while each chapter's `eyebrow` stays one of the four progression layers.

### Best Practices & Idioms Chapter (Required for technical subjects)
When the subject is a **programming language, framework, library, CLI tool, or developer-facing platform**, the course MUST include at least one chapter dedicated to idiomatic usage and best practices — typically the last chapter of the "Idioms & Best Practices" layer. It is not enough to sprinkle "good practice" notes across chapters; the learner needs a focused chapter that says *"here is how a senior person uses this thing"*.

Required content for that chapter:
- **Idiomatic style** — naming conventions, file organisation, the "blessed" way the community writes code in this stack. Use `side-by-side` blocks: naive code vs idiomatic code, with the diff explained.
- **Anti-patterns** — 4–6 concrete things to avoid, each with a one-line "why it bites you later". Use a `comparison-table` (Don't / Do / Why).
- **Performance gotchas** — the 2–4 mistakes that cause real performance problems (N+1 queries, unbounded recursion, hot-path allocations, missing indexes, blocking the event loop — whatever applies).
- **Security defaults** — the must-know defaults (escape user input, parameterised queries, principle of least privilege, secrets handling, CSRF/CORS/headers as relevant). If the topic has known footguns (`eval`, prototype pollution, SSRF, unsafe deserialization, etc.), name them.
- **Testing & tooling** — the recommended test runner, formatter, linter, type checker (when applicable), and what each is for. Short — pointers, not tutorials.
- **Code review checklist** — a final `takeaways`-style list of ~8 things a reviewer of this stack would flag.

For non-technical subjects (history, cooking, music theory, finance, etc.), this chapter is optional but encouraged — adapt it as "Conventions & Craft": how practitioners actually do this thing in the real world, common mistakes, taste markers, communities of practice.

### The Feynman Technique
Explain every concept as if teaching a curious beginner. If you can't explain it simply, you don't understand it well enough.

### Factual Freshness & Anti-Obsolescence (Required)
Courses live for years; facts written from training-data memory rot silently. Real failures this rule exists to prevent: a renamed product cited under its old name ("AWS SSO" four years after it became IAM Identity Center), a free-tier offer described with terms that changed a year earlier, a book linked in its superseded edition, "18 years of evolution" that becomes wrong every January.

- **For technical courses, create `courses/<slug>/versions.json` before writing chapter content.** This is a blocking authoring step, done after the outline is approved and before the first chapter file. Verify the stack with current sources (Context7 for library/framework/API docs, web/official sources for release lifecycle, LTS/EOL, registries, archived projects, and peer-dependency compatibility). Record the date, the version/channel the course will teach, and a short note when the choice is intentional:

  ```json
  {
    "verifiedAt": "2026-07-09",
    "libs": {
      "npm:vite": { "taught": "8.x", "note": "Rolldown default" },
      "endoflife:nodejs": { "taught": "24" },
      "packagist:laravel/framework": { "taught": "13.x" }
    }
  }
  ```

  Use the source prefixes consumed by `scripts/check-freshness.mjs`: `npm:`, `packagist:`, `pypi:`, `go:`, `github:`, and `endoflife:`. This manifest is not decorative; it is what lets scheduled maintenance detect silent drift later.
- **Date the course's target stack visibly.** In `course.config.js` metadata when the local pattern supports it, or in the intro chapter otherwise, state the stack and month/year the course was written or verified against (for example: "Verified against Laravel 13, PHP 8.5, and Sanctum 4 in July 2026"). This lets future reviewers distinguish "the ecosystem moved" from "the course was wrong when written."
- **Verify volatile facts before writing them — never from memory.** Volatile means: product/service names, pricing and free-tier terms, version numbers, certification names, market shares, book editions, default limits/quotas (timeouts, sizes), CLI command groups (alpha/beta), and anything with a date. Check via web search, official docs (WebFetch), or Context7. If you can't verify, don't state it precisely — generalize or drop it.
- **Prefer timeless formulations.** Anchor to fixed events, not to "now": write *"lancé en 2006"*, not *"18 ans d'évolution"*; *"le lendemain de Thanksgiving"*, not *"le 4e vendredi de novembre"*. Avoid "currently", "as of today", "the newest X" unless the sentence still reads true in three years.
- **Quarantine what must stay volatile.** Sometimes the course genuinely needs a perishable fact (a free-tier amount, a price order of magnitude). State it with its date/qualifier (*"depuis mi-2025"*, *"de l'ordre de"*), per provider when providers differ (never generalize one vendor's terms to all), and append a pointer to the authoritative page ("vérifie les conditions à jour sur …").
- **No invented statistics.** Every precise number ("80% of new projects", "doubles retention", "95% of incidents") needs a verifiable source — name it — or must be softened to a qualitative claim ("the large majority", "improves retention noticeably"). Plausible-sounding precision is worse than honest vagueness.
- **Name renames.** When a product was renamed, use the current official name and gloss the old one once: *"IAM Identity Center (ex-AWS SSO)"*. Pick ONE canonical spelling per product and use it across the whole course (and its sibling courses when they share a thread).

### Learning Architecture (per chapter)

```
1. ANALOGY      → Hook with a relatable everyday metaphor   (analogy block)
2. EXPLANATION  → Build understanding step by step          (explanation block)
3. DIAGRAM      → Visual reinforcement                      (svg block; a sim block only when time or a setting is the lesson)
4. CONCRETE     → Code, worked example, recipe, case study  (code or worked-example block)
5. COMPARISON   → Map new concept to what learner knows     (comparison-table block)
6. QUIZ         → 3–5 MCQs                                  (quiz block)
7. TAKEAWAYS    → 3 bullets summarising the essentials      (takeaways block)
8. RESOURCES    → Links to authoritative sources (REQUIRED)  (resources block)
```

Not every chapter needs all 8 elements — use judgment. But a normal teaching chapter should contain: an analogy or explanation, at least one concrete example or diagram, a quiz, key takeaways, **and a final `resources` block**. The closing chapter is the exception: its reading list precedes its final recap quiz.

### End-of-Chapter Resources (Required)

Each regular chapter closes with a `resources` block, **last in `blocks[]`**, after
`takeaways` / `quiz`. It carries the links for *that chapter's* subject — not the whole course.
The course-wide reading list lives in the closing chapter before the final recap quiz.

**Suggested group titles.** Adapt these categories to the course language and subject — a reader moving between courses must
see the same heading for the same kind of link. A title that names the chapter's subject
(`📖 Redis caching`) or a vague catch-all (`📖 Pour aller plus loin`, `📖 Resources`) both fail the
test: the first is not a category, the second hides which of these links is the authoritative doc.

| Role | FR | EN |
|---|---|---|
| Official docs for this chapter's subject (**required**) | `📖 Documentation officielle de ce chapitre` | `📖 Official documentation for this chapter` |
| Specs, RFCs, reference write-ups | `📝 Articles & références` | `📝 Articles & references` |
| Books | `📚 Livres` | `📚 Books` |
| Talks, videos | `🎥 Vidéos & confs` | `🎥 Talks & videos` |
| Tools, playgrounds, repos | `🛠 Outils` | `🛠 Tools` |
| Another course on this platform | `🔗 Sur cette plateforme` | `🔗 On this platform` |

Prefer primary sources appropriate to the subject; the other categories appear only when they have useful content.

**Usually 4–6 links per chapter**, spread across the groups that apply. Quality over quantity — three
pages the reader will actually open beat ten they will not.

Rules:

- **`note` is required on every item.** One or two sentences saying what the reader will find
  there and why it is worth the click — not a restatement of the label.
- **Link the exact page**, never the documentation root. `https://docs.docker.com/engine/storage/volumes/`,
  not `https://docs.docker.com/`. Verify the path against current docs (Context7 MCP) rather than
  recalling it — doc URLs move often.
- **Internal links**: `../<slug>/` for a *different* course, `#<chapter-id>` for a chapter of the
  *same* course. Never point `../<slug>/` at the course you are writing.
- **Escape HTML** in `label` and `note`: `&` becomes `&amp;`, `<Generic>` becomes `&lt;Generic&gt;`.
  Unescaped `<` is parsed as a tag and the text silently disappears.
- **Bilingual courses**: the `.en.js` and `.fr.js` chapters get the *same* block — same URLs, same
  order, `label` and `note` translated. Never leave one language behind.

**Verify every URL before writing it, and verify the right thing.** A status code alone is
not enough — these are the failure modes that shipped broken links across this platform:

- **The label must describe what is actually at the far end.** A link labelled "TanStack Router
  — official documentation" pointing at a maintainer's social account returns 200 forever and no
  checker will ever complain. Read the label against the destination, every time.
- **A 200 does not mean the page is the one you meant.** LangChain answers 200 on its retired
  tutorial paths while redirecting each to a generic overview; the Debian wiki answers 200 with an
  anti-bot challenge instead of the article. When a host is known to have reorganised, open the
  page rather than trusting the code.
- **Never cite a video whose title you could not read.** YouTube serves a consent wall to
  non-browser clients and returns 200 for nearly any well-formed id, so a video link cannot be
  verified from a status code. If you cannot attest what is in it, leave the group out — an
  absent group beats a fabricated attribution.
- **Never link a search-results page.** `youtube.com/results?search_query=…` is not a resource.
- **Write the post-redirect URL — except when the redirect pins a version.** Follow `301`/`308`
  to its target and write that. But when a site redirects a canonical path to a version-pinned or
  date-stamped snapshot (CrewAI's `/v1.15.17/`, MCP's `/2026-07-28/`, PostgreSQL's numbered docs),
  keep the canonical form: writing the resolved URL freezes the reader on today's release.
- **Prefer sources that do not move.** RFCs (`rfc-editor.org`), arXiv abstracts, NIST
  publications, man pages and — for subjects with no library to document — English Wikipedia.
  Confirm an RFC's or a paper's *title* against the document, not just that the number resolves;
  announcing "RFC 8446 — TLS 1.3" over the wrong number is invisible to every link checker.

**Chapters built by a helper.** A few courses do not declare `blocks[]` — they pass named fields
to a `makeLessonChapter()`-style helper in their own `content/_helpers.js` that assembles the
blocks. There, teach the helper a `resources` field that pushes the block last, then give each
chapter that field. Do not restructure the chapters to carry a raw `blocks[]`.

Reference implementation: `courses/spring-boot-for-laravel-devs/content/07-controllers-routing.fr.js`
— every chapter of that course carries one.

```js
    {
      type: 'resources',
      groups: [
        {
          title: '📖 Documentation officielle de ce chapitre',
          items: [
            { href: 'https://docs.docker.com/engine/storage/volumes/', label: 'Docker — Volumes', note: 'Cycle de vie, pilotes, partage entre conteneurs et sauvegarde.' },
            { href: 'https://docs.docker.com/engine/storage/bind-mounts/', label: 'Docker — Bind mounts', note: "Quand monter un dossier hôte plutôt qu'un volume, et les pièges de permissions." },
          ],
        },
      ],
    },
```

### Analogies
- Every major concept gets a real-life analogy.
- Use a consistent analogy universe when possible (all restaurant-themed, all house-themed, all road-trip-themed).
- The analogy must map cleanly — if it requires too many caveats, pick a different one.
- Prefer analogies grounded in the learner's stated background.

### Concrete Examples
The form of "concrete example" depends on the subject:
- **Programming / DevOps / data** → `code` blocks with realistic, syntactically correct code.
- **Math / science / statistics** → `worked-example` blocks plus `svg` diagrams.
- **Design / UI / UX** → annotated `svg` blocks or styled `side-by-side` mockups.
- **Languages** → `side-by-side` blocks with literal-translation gloss + natural translation.
- **Cooking / craft** → `worked-example` blocks with a `cue` on each step ("you'll see / smell / feel …").
- **Business / finance** → `worked-example` blocks with numbers, plus `comparison-table` blocks.
- **History / philosophy / soft topics** → short narrative `explanation` + `quote` block + cause-effect `svg`.

Whatever the form, make it **realistic and concrete** — never vague placeholder content. If the learner has a stated goal, tailor at least one example per chapter to that goal.

### Code Examples (when the topic involves code)
- ALL code must be syntactically correct and realistic — never placeholder/pseudocode.
- Use the `tabs` form of the `code` block when comparing approaches ("Before"/"After", "Approach A"/"Approach B").
- Include comments that reinforce the analogy.
- If the learner has a known tech background, bridge from their stack to the new one.

### Comparison Tables
- Use when bridging from a known concept to a new one (or contrasting two new concepts).
- Include a "Role" / "Why" / "When to use" column — not just "A = B".

### Cross-Linking to Sibling Courses on the Platform (Required when relevant)
This repo hosts **many courses** under `courses/`. When a chapter mentions a concept that has its own dedicated course on the platform, link to it — don't leave the learner to discover it by chance. This turns a standalone course into a connected learning path.

- **Discover what exists first.** Before writing, list the sibling courses (`ls courses/`) and note the slugs whose topics your course touches. Example for a Docker course: `kubernetes`, `aws`, `gcp`, `azure`, `cloud-intro`, `networking`, `github`, `gitlab-cicd`, `nginx`, `terraform`, `ansible`.
- **Link inline, at the point of mention.** When a notion that maps to another course first comes up in prose, link it right there using an `explanation`/analogy `html` field: `… orchestré avec <a href="../kubernetes/">Kubernetes (voir le cours)</a> …`. Use a **relative path from the course folder** — `../<slug>/` (note the trailing slash). Don't force it: link the first substantive mention, not every occurrence.
- **Group them in the closing chapter.** The closing `resources` block must include a dedicated group — `🔗 Sur cette plateforme` / `🔗 On this platform`, exactly as spelled in the taxonomy below — listing the relevant sibling courses with a one-line `note` on why each is the natural next step. Use the same `../<slug>/` relative `href`.
- **Only link courses that genuinely exist** in `courses/` and are genuinely related. Verify the slug resolves to a real folder; never invent a course link. A relative internal link is the one allowed exception to the "all `href`s must be real `https://…` URLs" rule for resources.

### Quizzes
- 3–5 MCQs after each main chapter; 8–12 MCQs in the closing chapter's final recap.
- Questions test UNDERSTANDING, not memorization.
- Include plausible distractors that address common misconceptions.
- Include `explanation` strings — the renderer shows them as feedback after submission.
- **Vary the position of the correct answer.** Do NOT default the correct option to the same index every time (a very common failure mode is making `correct: 1` — option B — for nearly every question). Spread `correct` roughly evenly across all option positions, and within a single chapter make consecutive questions land on different indices (for a 4-option/4-question chapter, aim for each of 0/1/2/3 used once). A reader should never be able to pass by always picking the same slot. When you write a question, place the right answer in a deliberately chosen slot and reorder the distractors around it — don't write the answer first and pad below it.
- **Bilingual courses:** the `correct` index AND the option ordering must be identical across the `.en` and `.fr` (etc.) files for each question — option at position `i` must mean the same thing in every language. Quick self-check after authoring: the distribution of `correct` values across the whole course should look balanced (e.g. not 85% at index 1), and every `.en`/`.fr` pair must share the same `correct` sequence.
- The shared `quiz` engine handles state, scoring, retry, and the "≥70% = pass" message — you only supply the data.

## The Closing Chapter: "Where to Go From Here" (Required)

A full course should end with this chapter; adapt short lessons to the requested scope. It transforms the course from a finite tutorial into the start of a real learning journey. Without it, the learner is left wondering "what now?" — and that's a failure of the course, not the learner.

### Title

Default to **"Where to Go From Here"**. Acceptable variations when they fit the course tone better: *"Next Steps"*, *"Continue Your Journey"*, *"What's Next"*, *"Beyond This Course"*. Keep it inviting, never patronizing. Translate the title to the learner's chosen language.

### Required block sequence (in this order)

1. **Roadmap diagram** — `svg` block. Subway map / skill tree showing where they started → what this course covered (✅ completed) → what comes next (branching to advanced topics). Apply the same accessibility rules as all other SVGs (`label` for `aria-label`, WCAG AA contrast, no white-on-green / red-on-green). Use the course's color palette: completed nodes in `var(--success)`, current frontier in `var(--accent)`, future nodes muted/dashed.

2. **Advanced topics not covered** — `advanced-topics` block. 4–8 items. Each item: `title`, `what` (one-sentence plain-language explanation, with an analogy if it helps), `why` (one-sentence "when the learner will need it"). Be honest about why it was skipped: *"This adds complexity that pays off only at scale — come back when you have 1000+ users."* / *"This is mostly relevant for professional performers."*

3. **Suggested next projects** — `next-projects` block. 3–5 concrete next-step ideas. Each item: `title`, `description?`, `difficulty: 'easy' | 'intermediate' | 'challenging'`, `reinforces: string[]` (the 2–3 concepts/skills it practices). Build on the course's running example/project when possible (continuity > novelty).

   For non-doing topics (history, philosophy, theory), use a `resources` block titled "Suggested Next Reads & Reflections" instead, with a guided reading list, a reflection prompt, or a debate/discussion question.

4. **Curated external resources** — `resources` block. This is the **course-wide** reading list, distinct from the per-chapter `resources` blocks (see "End-of-Chapter Resources"). Duplication between the two is expected and fine.

   Group titles are a closed set here too — the five from "End-of-Chapter Resources", minus the chapter-scoped doc title, plus three of its own:

   | Role | FR | EN |
   |---|---|---|
   | Official docs for the whole course | `📖 Documentation officielle` | `📖 Official documentation` |
   | Books — title + author + one-line "why this book" in `note` | `📚 Livres` | `📚 Books` |
   | Deep-dive courses, paid or free | `🎓 Cours` | `🎓 Courses` |
   | Discord, subreddits, forums, Stack Overflow tags, meetups | `👥 Communautés` | `👥 Communities` |
   | Specs, RFCs, reference write-ups | `📝 Articles & références` | `📝 Articles & references` |
   | Conference talks, lectures, YouTube channels | `🎥 Vidéos & confs` | `🎥 Talks & videos` |
   | What to explore next in the ecosystem | `🛠 Outils` | `🛠 Tools` |
   | Sibling courses under `courses/` | `🔗 Sur cette plateforme` | `🔗 On this platform` |

   Include `🔗 Sur cette plateforme` / `🔗 On this platform` whenever at least one related sibling course exists — link each with a relative `../<slug>/` `href` and a one-line `note` on why it's the natural next step. See "Cross-Linking to Sibling Courses on the Platform".

   Quality over quantity: 3 great resources per category beats 10 mediocre ones. External `href`s must be real `https://…` URLs pointing at a precise page, not a documentation root; the one exception is internal links to sibling courses, which use a relative `../<slug>/` path (the renderer adds `target="_blank" rel="noopener"` automatically).

5. **Final recap quiz** — `quiz` block with `title: 'Final recap'` and **8–12 MCQs** spanning the entire course. Tests synthesis and connections, not isolated facts. The renderer shows a celebratory completion screen on a passing score (≥70%).

### Tone

This chapter is a send-off, not a goodbye. Open with a short paragraph (set as `intro:` on the chapter object) that acknowledges what the learner just accomplished, then point them forward. Avoid fake humility ("you've barely scratched the surface") and hype ("you're now an expert!"). Be honest and warm.
