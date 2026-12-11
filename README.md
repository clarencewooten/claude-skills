# Claude Code skills

Skills I use every day while building [CoFounder.AI](https://cofounder.ai/?utm_source=github&utm_medium=readme&utm_campaign=claude-skills), shared so you can use them too.

| Skill | What it does |
|---|---|
| [**declutter**](plugins/declutter) | Takes a copy-heavy page from *self-explanatory* to *self-evident*. It shows you a before/after review, and nothing changes until you approve it. |

## Install

In Claude Code:

```
/plugin install declutter --marketplace clarencewooten/claude-skills
```

On Claude Code before 2.1.275, add the marketplace first:

```
/plugin marketplace add clarencewooten/claude-skills
/plugin install declutter@clarencewooten-skills
```

Or copy a skill folder into your project, where your whole team gets it:

```bash
git clone https://github.com/clarencewooten/claude-skills
cp -r claude-skills/plugins/declutter/skills/declutter .claude/skills/
```

---

## declutter

Most wordy screens aren't badly written. A sentence is doing a job the interface should do. Halving the words on a site
raised measured usability 58% in Nielsen's classic study, and users read only about a quarter of what's on a page.
But blind cutting backfires: unlabeled icons get ignored, and long copy that answers real objections still beats short
copy at checkout. `/declutter` handles both sides of that.

```
/declutter app/settings/page.tsx
```

[![The review page: a marked screenshot of the live page beside a numbered mockup of the redesign](examples/declutter/review.png)](https://clarencewooten.github.io/claude-skills/examples/declutter/review/)

**What it does**

1. **Inventories every string a person sees.** That covers JSX text, `placeholder`, `aria-label`, toasts and
   translation keys resolved to your English catalog (next-intl, react-i18next or plain JSON), with a flag on each
   string for happy talk, instructions, filler and protected copy.
2. **Gives each string one verdict, in a fixed order.** Protected copy comes first and is never cut: prices and
   renewal, consent, destructive consequences, errors, input labels, and what an AI did. Then each remaining string is
   cut, converted into interface (a badge, a default, a merged label, a real button), shortened, or moved behind one
   disclosure. Every verdict cites a rule, and every rule cites its evidence.
3. **Shows you before it touches anything.** Each section gets a marked screenshot of the live page beside a detailed
   mockup of the redesign, with matching numbers on both. Untick what you don't want, press **Copy approval**, and send
   back the line.
4. **Applies only what you approved,** re-translates the keys it changed, and runs an accessibility and i18n guardrail
   check on the diff.

**[Try the live review page →](https://clarencewooten.github.io/claude-skills/examples/declutter/review/)** Untick a
change and press Copy approval. It was built from [`before.html`](examples/declutter/before.html), a deliberately wordy
demo page.

**Make it yours.** Copy [`house-rules.example.md`](plugins/declutter/skills/declutter/house-rules.example.md) to
`.claude/declutter.md` in your project. List the product names that must never be shortened, where your UI primitives
live, your translation command, and your theme colors, so the mockup looks like your app. House rules override the
cutting rules.

**Works with** React/Next.js projects (`.tsx`, `.jsx`). For other frameworks, the inventory script steps aside and Claude
reads the templates itself; the rest of the skill works the same. Marked screenshots need a browser tool in your
Claude Code session; without one, the skill asks you for screenshots.

**The research** behind every rule, with sources: [`references/evidence.md`](plugins/declutter/skills/declutter/references/evidence.md).
The rules themselves: [`references/rules.md`](plugins/declutter/skills/declutter/references/rules.md).

## Develop

```bash
npm install
npm test        # runs the inventory against fixture projects (next-intl, i18next, no i18n)
```

Issues and pull requests are welcome.

## License

[MIT](LICENSE) © 2026 Clarence Wooten
