# interactive-course

A skill for creating interactive courses on any subject, or your own learning
platform: analogies, progressive explanations, static and animated diagrams,
worked examples, exercises and quizzes. Programming, finance, science, music,
cooking and other teachable subjects.

It distributes a method and a reusable engine. It does not impose its author's
courses, catalogue or running project. The Git Basics demo is replaceable.

[Version française](README_FR.md)

## Use the skill

Install only this skill, without the `commit` skill:

```sh
npx skills add francky-d/agent-skills --skill interactive-course
```

Or in Claude Code:

```text
/plugin marketplace add francky-d/agent-skills
/plugin install interactive-course@francky-d
```

You can also use the individual `interactive-course.zip` archive or copy only
this directory. Its engine, templates, license and tools are included; no other
skill is required.

Install this folder in the skill location supported by your agent. The
`francky-d/agent-skills` repository also documents CLI and plugin installation.
Ask for the result in natural language, or prefix your request with
`$interactive-course` if your agent supports explicit skill invocation.

State your background, goal, language and desired format. The agent asks for
missing context and proposes an outline before writing. Request a short lesson,
a full course or a platform with several learning paths. These prompts are
examples to adapt, not a list of supported subjects.

## Example prompts

### Learn something new

> Use interactive-course to teach me music theory from scratch. I know no
> notation or terminology. My goal is to understand chords and compose a short
> melody. Build an English course with everyday analogies, simple diagrams,
> progressive exercises and explained quizzes. Propose the outline first.

### Transfer an existing skill

> I know Laravel and PHP and want to learn Symfony. Build an interactive course
> that bridges routing, controllers, dependency injection, ORM and security from
> what I already know. Explain differences as carefully as similarities. Include
> side-by-side comparisons and request-lifecycle diagrams. Propose an original
> running project and build it progressively. Verify the taught versions and
> present the outline before writing.

### Move from PHP to Go

> I develop in PHP and want to learn Go. Bridge types, structs, methods, interfaces
> and error handling from what I know, and show where PHP habits do not transfer.
> Propose a command-line tool as the running project. Introduce concurrency with
> an analogy and an animated diagram. Teach the reasoning rather than translating
> PHP line by line.

### Understand a budget through envelopes

> Teach me to build a monthly budget using envelopes for housing, groceries,
> leisure and unexpected expenses. Use fictional amounts, simple tables and
> exercises where one expense changes. Explain recurring costs, surprises and
> savings progressively. Make this a short interactive course for a beginner.

### Learn networks through parcel delivery

> Explain what happens when I open a web page. Use parcel delivery as the starting
> analogy for addresses, routes and exchanges. Clearly distinguish the analogy
> from how the Internet actually works. Include simple diagrams and an animation
> of a request's journey, then questions that help me explain it in my own words.

### Learn photography from drawing

> I draw and already understand composition, shadows and perspective. Teach me
> photography from those skills. Introduce framing, light, aperture, shutter speed
> and sensitivity with comparisons and small assignments using a phone or camera.
> Explain how drawing a scene differs from photographing it.

### Become more confident in the kitchen

> I can follow recipes but struggle to improvise. Create an interactive course
> on seasoning, cooking methods and organization. Use a simple seasonal meal as
> the running project, with diagrams, comparisons and observation exercises.
> Animate only transformations that are otherwise difficult to understand.

### Explain a computer through a kitchen

> Teach me how a computer works using a kitchen: cooks, the counter, the pantry
> and incoming orders. I know nothing about computing. Connect that analogy to
> the CPU, RAM, storage and operating system, and explain where each comparison
> stops working. Use simple diagrams and an animation only when it helps follow
> a task being executed. End each chapter with a quiz and a short recap.

### Teach a nontechnical subject from familiar ideas

> Create an interactive course on reading financial statements. I can manage a
> household budget but know no accounting. Use that background to explain the
> balance sheet, income statement and cash flow. Use a fictional company as the
> case study, tables, guided calculations and interpretation quizzes. No code.

### Ask the agent to propose a running project

> I want to learn descriptive statistics. Propose three beginner-friendly running
> projects and explain what each teaches. After I choose, build the course around
> it with consistent examples, visualizations, exercises and worked solutions.
> Do not assume the project is a software application.

### Explore a mechanism

> Teach me queues and service saturation through a restaurant. Add a simulation
> where I can change the number of servers and customer arrival rate. Explain
> what changes and why, label the simulation as a simplified model, and quiz me
> about the observed situations. Keep diagrams static when animation adds no value.

### Build an independent learning platform

> Use interactive-course to build my gardening learning platform for beginners.
> Propose courses and a progressive path covering soil, sowing, watering and
> seasons. Include a home page, catalogue, chapter navigation, quizzes, light/dark
> theme and local progress. Suggest growing a small vegetable garden as the
> running project. Do not retain the demo courses. Agree on the platform outline
> with me before writing the courses.

### Maintain an existing course

> Review this course and add a chapter on common mistakes. Preserve its level
> and teaching style. Update the introduction plan, links, final quiz and catalogue
> metadata. Check phone layout and both themes; report any checks you could not run.

## Output

- A standalone `courses/<topic>/` course, or a platform with home, catalogue,
  learning paths, personal lists and dashboard.
- Engine files in `shared/`; your configuration and data in `site/`.
- Chapters written as JavaScript data objects, rendered by the shared engine.

The site has no build step or runtime JavaScript dependencies. Progress stays in
this browser: no user accounts or device synchronization. External fonts are
optional. Serve the result over HTTP; `file://` cannot load the ES modules.

Core content checks use Node. Browser checks and share previews have optional
development prerequisites documented in the skill.

## Customize and update

Choose a unique `storageNamespace` in `site/config.js` so different platforms
under one origin keep their preferences, lists and progress separate. Put your
course metadata in `site/courses.js`, and your paths in `site/paths.js`.
A running project is optional; choose one or ask the agent to propose one.

Updating the engine must preserve your `site/`, courses and customized pages.
See [configuration and updates](references/distribution.md).

MIT — see [LICENSE](LICENSE).
