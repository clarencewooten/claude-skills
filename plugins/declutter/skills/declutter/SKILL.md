---
name: declutter
description: Takes a copy-heavy page or feature from self-explanatory (the interface explains itself in sentences) to self-evident (labels, defaults, structure and hierarchy make it obvious). Inventories every string a person sees, including i18n catalog text (next-intl, react-i18next, plain JSON catalogs), protects the copy that must stay (prices, renewal, consent, destructive actions, errors, input labels, what an AI or automation did), and decides for each string whether to cut, shorten, convert it into interface or move it behind one disclosure. Before touching any file it builds a review page, a live screenshot of each section beside a detailed mockup of the redesign with every change numbered, and waits for the user's green light. Use when someone says a page is too wordy, copy-heavy, over-explained, cluttered with text, "too many explanations", "make it self-evident", "cut the copy", "less text", "declutter", or types /declutter. Not for visual simplification (color, cards, layout) or for copy that is unclear rather than excessive.
argument-hint: "<route, component path or feature name>"
---

# /declutter: from self-explanatory to self-evident

Steve Krug's two tiers. **Self-evident**: a person glances at the screen and knows what it is and what to do.
**Self-explanatory**: it takes a little reading. Most copy-heavy screens sit in the second tier because a sentence is
doing a job the interface should do. This skill moves the meaning into the interface and keeps only the words that
carry a decision.

Why it works, briefly: halving the words on a site raised measured usability 58% (Morkes & Nielsen, 1997); users read
20–28% of a page's words; boxed explainers and coach marks are the least-read things on a screen. Why it has limits:
an unlabeled icon got 44% use against 89% for a labeled button, and long copy that answered real objections beat short
pages by 30–52%. Full evidence with sources: `references/evidence.md`.

The bar is not fewer words. It is that a person understands the screen faster and nothing they needed went missing.

## The stance

1. **Fix the design before the words.** For every sentence that explains, first try to make it unnecessary: a signifier,
   a convention, a correct default, input normalization, a preview, inline validation, a merged label and value, grouping.
   Only then shorten what is left. Catalog: `references/techniques.md`.
2. **Specific beats short.** When text carries a decision, rewrite it, don't delete it. "Find contact details" beat
   "Start now" by 30% on GOV.UK.
3. **Protect first, then cut.** The protected list is checked before anything else, so no later rule can remove it.
4. **Uncertainty keeps.** If no rule clearly applies, the string stays and the log says so.
5. **No green light, no edit.** The user approves a before/after mockup first. Until then, nothing in the repo changes.

## House rules

Before anything else, look for a house-rules file in the project: `.claude/declutter.md` (or the path the user names).
It holds what this skill can't know: product and feature names that must never be shortened, the design system and
where its primitives live, the i18n setup and its translation command, which branch to read from, extra protected
surfaces, and the QA or release-notes steps the team expects. Its rules **override** the cutting rules below. If there
is none, carry on with the defaults and mention once, in the review, that `house-rules.example.md` (next to this file)
shows how to add one.

## Run it

### 1. Scope
- Find the surface: the route's page file and the components it renders. Prefer the paths the house rules name; skip
  anything they mark deprecated.
- **Read the code you will ship from**, not a stale checkout: fetch the base branch (house rules, else the repo's
  default) and inventory a worktree or `git archive` of it if the local branch is behind.
- Name three things before cutting: **who** sees it (first visit or daily use), **the one job** of the screen, and whether
  it is a **commitment point** (paywall, plan change, connect an account, invite, delete, send).
- If it is checkout, upgrade, cancel, billing or consent, every change there is a **proposal** (rule P2).

### 2. Inventory
```bash
node <this skill's dir>/scripts/inventory.mjs <page or component paths> --follow 2 \
  --md <scratch>/before.md --json <scratch>/before.json
```
Run it from the project root. It needs `typescript` (the project's, or any installed copy) and reads React/JSX files
(`.tsx`, `.jsx`, `.ts`, `.js`). It lists every visible string: JSX text, copy attributes (`placeholder`,
`aria-label`, `title`, `alt`, `label`, …), toasts, copy-named object keys, and translation calls (`t('key')`,
`t.rich`, `useTranslations`, `getTranslations`, `useTranslation`, `i18n.t`) **resolved to the English catalog**. It
finds the catalog itself (`messages/en`, `locales/en`, `public/locales/en`, `src/i18n/en`, `en.json`, …); pass
`--messages <dir or file>` if it can't. Each string gets its element, word count, where to edit, and flags
(`protect?`, `happy-talk`, `instructs`, `filler`, `boilerplate`, `cta>2w`, `placeholder-instructs`, `tooltip`,
`long-sentence`, `generic-link`, `t-dynamic`). Flags are leads, not verdicts. The source count includes every branch
and state, so it is higher than any one screen.

Read `t-dynamic` keys' catalog branches by hand. Read the components for what the script can't see: copy assembled in
helpers, server-fetched text, and AI-generated messages (out of scope; those are prompts). For Vue, Svelte, Angular or
server templates, inventory by reading the files; the rest of the skill works the same.

### 3. Give every string one verdict
Work through `references/rules.md`. The order is the decision table, and the first match wins:

| # | Verdict | When |
|---|---|---|
| 1 | **Keep, protected** | Rules P1–P8: money and renewal, consent and legal, destructive consequences, errors, input labels, what the AI did, sign-in instructions |
| 2 | **Keep, objection** | Answers a question people actually ask at a commitment point. Tighten and structure, never delete |
| 3 | **Cut** | Happy talk, instructions for obvious actions, restated titles and labels, decorative callouts, duplicates (C1–C6) |
| 4 | **Convert** | A design element can carry the meaning (`references/techniques.md`) |
| 5 | **Shorten** | Needed but bloated: apply the filler cuts and budgets (S1–S9) |
| 6 | **Disclose** | Needed by few, not decision-critical: one level of `<details>`/Collapsible with a specific label (D1–D3) |
| 7 | **Visually hidden** | Only the accessible name of a conventional icon control (D4) |
| 8 | **Keep, default** | Nothing matched |

Write the result as the mockup manifest's `changes`, `proposals` and `kept` (format at the top of
`scripts/mockup.mjs`): number the changes 1…n in page order, proposals P1…Pn. Every change carries its section,
before, after (`null` = removed), verdict, rule id and a one-line why.

### 4. Before: marked screenshots of the live page
- Open the surface in a browser where the user is already signed in: local dev, a preview deploy, staging or
  production. Never type the user's password or click through a certificate warning; ask them instead.
- Paste `scripts/preview.js` into the browser's JavaScript tool, then
  `__declutter.load([{id, before, cut}, …])` with that section's changes and `__declutter.mark()`. Each change gets an
  outline and its number (red = removed, amber = changed). `load` reports which changes it found on screen; scroll to
  the ones lower down, and note any it can't find (another state, a dialog) so the mockup shows them anyway.
- Screenshot each section with marks, cropped to the content pane, saved to disk. One image per section, the region
  that holds its changes. Then `__declutter.reset()`.
- No browser tool in this session? Ask the user for screenshots, or skip the marks and say so in the review.

### 5. After: a detailed mockup of the redesign
For each section, write an HTML fragment (`<scratch>/after/<section>.html`) that shows the same region **as it will
look once shipped**: same structure, the new copy, and every conversion actually drawn (the badge, the default
selected, the merged label, the disclosure closed). Build it from the component source and the before screenshot,
with the kit classes listed in `scripts/mockup.mjs` (cards, fields, labels, buttons, rows, pills, toggles, segmented
controls, in light and dark). Set the manifest's `kit` colors and font to match the app (read its theme tokens or
the screenshot), so the mockup reads as the same product. Use real content from the screenshot, not lorem ipsum.
Put `data-change="n"` on each changed element, and `<div class="a-cut" data-change="n">old text</div>` where copy was
removed, so the numbers match the before marks.

### 6. Build the review page
```bash
node <this skill's dir>/scripts/mockup.mjs <scratch>/manifest.json <scratch>/review
```
It writes `review/index.html` and `review/shots/`: per section, the marked screenshot beside the mockup, then the
numbered changes with a checkbox each; protected-copy proposals start unticked; the kept-on-purpose list sits at the
end. Its **Copy approval** button produces a line like
`Approve /declutter Settings: 23 of 25 changes, skip #4, #9. No proposals.`

Share it the best way this session allows: publish the folder as an artifact or page if a publishing tool is
available (index.html plus every file in `shots/`, kept private to the user), otherwise open it in the browser
tool, otherwise give the user the absolute path to `index.html`.

### 7. Stop for the green light
Send the link and stop. Nothing is edited until the user approves in chat, with that line or in their own words. If
they ask for changes to the mockup, revise the fragments, rebuild and republish to the same place, then wait again. An
approval covers the numbered changes it names, no others.

### 8. Apply exactly what was approved
- Work on a branch or worktree cut from the base branch, never on a stale local one.
- **Catalog text** is the source of truth when the project has one. Edit the English catalog, never a call site's
  literal. Cutting a string means deleting the `t()` call, its JSX wrapper and now-empty spacing, and deleting the
  key from the English catalog. Keep key names when only the text changes.
- Conversions are code: build them as the mockup drew them, from the project's existing UI primitives and design
  system (house rules say where). No new dependency for a copy pass.
- **Other locales follow English.** If the project has a translation command (house rules name it), run its dry run
  first and read it. If it wants to translate more strings than you changed, other English is already untranslated;
  keep only your keys in this change and tell the user how many others are pending. Then run the project's i18n
  checks. If there is no pipeline, list the keys each other locale now needs, and don't call the run finished.
- Never size a container to the new shorter English (rule L1). Translations of short labels run 2–3× longer.

### 9. Check the guardrails
Run the G-list in `references/rules.md` on the diff: every input still has a visible label; accessible names start with
the visible text; icon controls have names; links say where they go; errors still say what to do; nothing protected was
collapsed, truncated or hidden; nothing hides a gesture without a visible cue. Re-run the inventory with
`--json after.json`, then `inventory.mjs --compare before.json after.json` for the string-level diff.

### 10. Report, and hand off
- Words before → after in the changed copy, and the source totals from `--compare`.
- What changed, by verdict and rule id, and anything the approval skipped.
- Any approved change that couldn't be built as mocked, and why.
- Commit and push only when the user asks. Once deployed, screenshot the shipped page against the mockup, and run
  whatever QA the house rules require before a PR.
- The validation the change deserves (rule V2): a five-second test for first-visit screens, a cloze test for copy that
  teaches, an A/B or holdout judged on activation or payment near a commitment point. Never on clicks alone.
- If the project keeps a changelog or release notes and the screen changed visibly, add one entry for it.

## Wording rules that override cutting
- Product, feature and plan names stay exactly as written (house rules list them). Never abbreviate them.
- Third-party products keep their full names: "Google Calendar", never "Calendar".
- Never shorten a name for what an AI does into a vaguer one ("AI assistant" to "AI").
