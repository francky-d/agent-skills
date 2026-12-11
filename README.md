# agent-skills

Independent skills for coding agents. Install one skill without installing the
others. Each directory includes its instructions, resources, documentation and
license, and also works as its own Claude Code plugin.

[Version française](README_FR.md)

| Skill | Purpose | Guide |
|---|---|---|
| `interactive-course` | Create interactive courses on any subject or your own learning platform | [Usage and prompt gallery](skills/interactive-course/README.md) |
| `commit` | Propose focused Conventional Commits messages from the actual diff | [Usage](skills/commit/README.md) |

## Install only the skill you want

With the [skills CLI](https://github.com/vercel-labs/skills):

```sh
# Only the course creator
npx skills add francky-d/agent-skills --skill interactive-course

# Or only the commit helper
npx skills add francky-d/agent-skills --skill commit
```

With Claude Code, add the marketplace once, then choose a plugin:

```text
/plugin marketplace add francky-d/agent-skills
/plugin install interactive-course@francky-d
```

For the commit helper, use `/plugin install commit@francky-d` instead.
The marketplace lists independent plugins; adding it does not install every skill.

You can also copy only `skills/interactive-course/` or only `skills/commit/`
into the skill directory supported by your agent. For example, copy the selected
folder into a project's `.claude/skills/` for Claude Code. There is no shared
runtime between the two skills.

**Previous combined plugin:** if you installed `agent-skills@francky-d`, it has
been replaced by the two individual plugins. Uninstall that combined plugin and
install only the individual plugins you want; existing generated courses are
separate project files and are not removed by uninstalling the skill.

## Individual archives

The manual **Package individual skills** workflow produces separate
`interactive-course.zip` and `commit.zip` downloads, without publishing a release.
Each archive contains only its own self-contained skill folder. Or build them
locally with the Python standard library:

```sh
python3 scripts/package-skills.py
```

Archives are written to `dist/` (ignored by Git). Extract the archive you need
and place its skill folder where your agent discovers skills.

## Example prompts for interactive-course

The skill reproduces a teaching method, not the author's course catalogue.
Use your own subject and running project, or ask the agent to propose one.

> **Start from zero:** Teach me music theory with everyday analogies, simple
> diagrams, short exercises and explained quizzes. I want to compose a melody.

> **Transfer a known skill:** I develop in PHP. Teach me Go by comparing types,
> interfaces and error handling, including where my existing habits do not apply.
> Propose an original command-line project and a progressive course outline.

> **Use a familiar analogy:** Explain the journey of a web request through parcel
> delivery. Show where the analogy breaks down and animate the exchanges only
> when it helps understanding.

> **Learn a practical subject:** Teach me to build a monthly budget through
> envelopes for different expenses, using fictional figures and guided exercises.

> **Create my platform:** Build a gardening learning platform for beginners.
> Propose courses, a learning path and an optional vegetable-garden project.
> Include a catalogue, quizzes and local progress, without keeping demo courses.

The [full prompt gallery](skills/interactive-course/README.md) also covers
photography, cooking, Symfony from Laravel, simulations and maintaining a course.
A platform is static, with browser-local progress: no accounts or payment system.

## Try the course demo

Serve `skills/interactive-course/` over HTTP with a local static server. Open
its `index.html` for the platform or `courses/example-course/` for Git Basics.
The demo is replaceable; generated courses may cover any subject.

## Repository structure

```text
agent-skills/
├── .claude-plugin/marketplace.json  # lists two independent plugins
├── skills/
│   ├── interactive-course/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── SKILL.md, README.md, README_FR.md, LICENSE
│   │   ├── shared/                 # bundled course engine
│   │   ├── site/                   # example settings and data to replace
│   │   ├── courses/                # template and replaceable demo
│   │   ├── scripts/, references/
│   │   └── engine.version.json
│   └── commit/
│       ├── .claude-plugin/plugin.json
│       └── SKILL.md, README.md, LICENSE
└── scripts/package-skills.py
```

## Maintaining the course skill

`My-courses` is the development source; this repository distributes the exported
skill. Engine changes are made upstream and exported, not patched independently
here. Each bundle records its source commit, content hash and whether the source
had local changes. Regenerate from a committed source before publishing a release.

CI checks the bundle and its examples. The manual **Compare with course skill
upstream** workflow reports differences from an upstream ref separately from
whether the current bundle is valid. Consumer updates preserve `site/` and courses.

MIT — see [LICENSE](LICENSE).
