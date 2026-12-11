# Specialized blocks

These are optional tools, not required subjects or projects. The source site's
courses and running project are not part of the public distribution.

## Running projects

Use a project when it reinforces the learning goal: a recipe collection, a
fictional household budget, a research question, a small app, or a musical piece.
The user may choose it or ask the agent for proposals. Do not impose a software
project on a nontechnical course.

`wall` opens with an observable problem:

```js
{ type: 'wall', milestone: 'first-draft',
  symptom: '<p>The monthly plan spends more than the household earns.</p>',
  unlocks: ['Separate fixed costs from adjustable spending'] }
```

`project-step` defines what the learner changes and how to verify it:

```js
{ type: 'project-step', milestone: 'first-draft', title: 'Balance the plan',
  tasks: ['List fixed costs.', 'Adjust one discretionary category.'],
  doneWhen: ['Planned spending does not exceed income.'] }
```

Optional fields: `startsFrom`, `goal`, `endpoints` (software only), `checkpoint`.
Both work without a project reference page. To link badges, configure a project
in `site/config.js` with `title`, `href`, and an optional `milestoneAnchor(token)`
function. A course selects it using `runningProject: 'your-project-id'`.
Project contract validation is a site-owned optional adapter, not an engine rule.

## Cloud and deployment

- `cloud-hierarchy`: explorable resource containment, with optional identity and
  billing attachments. Read its Node/view schema in `content-schema.md` and the
  renderer's header comment before writing it.
- `tech-sheet`: how to run a container image; `image`, `facts` and/or `env`.
- `cost-sheet`: resources, estimate and teardown for a billable practical lab.
  Prices require dated current sources. This block does not compute live prices.

Do not use these blocks in a course merely to exercise the engine. Their purpose
is specific; ordinary explanations, worked examples and tables suit other topics.
