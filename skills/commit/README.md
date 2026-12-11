# commit

An independent skill for writing focused Conventional Commits messages from the
actual diff. It has no dependency on interactive-course or any course engine.

Install only this skill:

```sh
npx skills add francky-d/agent-skills --skill commit
```

Or in Claude Code:

```text
/plugin marketplace add francky-d/agent-skills
/plugin install commit@francky-d
```

You can also copy this directory alone into your agent's skill directory.

Example: “Review my changes and propose atomic Conventional Commits messages,
explaining why each change is needed.” By default the skill proposes messages;
it runs git commit only when requested.

MIT — see [LICENSE](LICENSE).
