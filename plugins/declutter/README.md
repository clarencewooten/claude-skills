# declutter

Takes a copy-heavy page from *self-explanatory* (the interface explains itself in sentences) to *self-evident*
(labels, defaults, structure and hierarchy make it obvious). It builds a before/after review you approve before any
file changes.

```
/declutter <route, component path or feature name>
```

- [`skills/declutter/SKILL.md`](skills/declutter/SKILL.md): the workflow
- [`references/rules.md`](skills/declutter/references/rules.md): the rules, with ids the review cites
- [`references/techniques.md`](skills/declutter/references/techniques.md): interface patterns that replace sentences
- [`references/evidence.md`](skills/declutter/references/evidence.md): the research, with sources
- [`house-rules.example.md`](skills/declutter/house-rules.example.md): copy to `.claude/declutter.md` to fit your project
- `scripts/inventory.mjs`: lists every visible string (needs `typescript`, which most React projects already have)
- `scripts/preview.js`: numbers the proposed changes on the live page for the before screenshot
- `scripts/mockup.mjs`: builds the review page (no dependencies, no network)

Install in Claude Code:

```
/plugin install declutter --marketplace clarencewooten/claude-skills
```

See the [repo README](../../README.md) for other install options and an example.
