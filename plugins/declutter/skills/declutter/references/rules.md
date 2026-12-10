# Declutter rules

Cite the rule id for every change in the report. Rules are grouped in the order the verdict table checks them.
Evidence and sources for each group: `evidence.md`.

## P — Protected. Never cut, collapse, truncate (`line-clamp`, `truncate`) or hide
Edit only to make it plainer or to front-load the key word, and list the edit as a proposal.

- **P1 Money.** Price, billing period, renewal date and the fact that it renews, trial-to-paid terms, fees, taxes,
  refunds, how to cancel, credits and what spends them. Plan pickers, upgrade modals, trial banners, billing
  settings, usage meters.
- **P2 Commitment screens are proposals only.** Checkout, upgrade, plan change, cancel, consent: no edit is applied
  automatically; each goes in the report as before/after for a person (and legal, for billing or consent) to approve.
  ROSCA, FTC Act §5, state auto-renewal laws (California since July 1, 2025) and GDPR Art. 12 still require this copy,
  even after the FTC click-to-cancel rule was vacated in July 2025.
- **P3 Consent, privacy, data use, legal, attestation.** Consent and legal components, the cookie banner,
  integration permission scopes ("what this app can do with your Gmail"). Terms and privacy pages are never touched.
- **P4 Destructive actions.** Keep the object's name, the consequence ("permanently deletes 14 files"), whether it can
  be undone, and buttons named by outcome ("Delete business", "Keep it"). Never reduce to "Are you sure?" or Yes/No/OK.
- **P5 Errors.** What happened, why if known, what to do next, next to the field, in text, never by color alone.
  Errors are where copy grows. Never generalize a specific error.
- **P6 Input labels.** Every input keeps a visible label, optional ones included. A placeholder is never a label.
- **P7 What the AI did.** Copy saying what an AI feature, agent or automation did, will do, did not do, is waiting on
  approval for, which sources or data it used, and its limits. Recommendation reasons, proof of work, approval
  queues, activity logs. This is what lets people trust it, not clutter.
- **P8 Sign-in.** Magic-link, one-time-code and SSO instructions: people on corporate mail and new devices depend on them.

## O — Objection-answering (keep, tighten, structure)
- **O1** Copy that answers a question people actually ask at a commitment point (how it works, what it costs, what
  happens next, will it touch my data) stays. Tighten it, give it headings and short paragraphs, put the answer first.
- **O2** Deleting it needs an A/B test or holdout on a downstream outcome (activation, payment), never a judgment call.

## C — Cut on sight (unprotected surfaces)
- **C1 Happy talk.** "Welcome to…", "Here you can…", "This page lets you…", "Let's get started", self-congratulation.
- **C2 Instructions for the obvious.** "Click the button below to…", "Use the search bar to search", "Tap to open".
- **C3 Restatement.** A subtitle restating the title, helper text restating the label, a tooltip repeating the label,
  a section description restating its heading, a toast repeating what the screen already shows.
- **C4 Duplicates.** The same fact shown twice (a count in the heading and the body; a status as a badge and a sentence).
- **C5 Decorative callouts.** "Pro tip" boxes and colored info banners with no task-critical fact. Fold the one
  critical fact, if any, into the label or control. Boxed explainers are banner-blinded.
- **C6 Push tours.** Welcome tours, "What's new" modals, coach-mark chains on a surface people can figure out
  by using it. Replace with an empty state or a single just-in-time tip (T7), keep anything useful reachable on demand.

## S — Shorten (needed but bloated)
- **S1 Filler.** Delete "just", "simply", "really", "very", "easily", "quickly", "basically", "actually", "seamlessly".
- **S2 Boilerplate.** Delete "you can", "there is/are", "in order to", "be able to", "please", "please note", "now"
  in CTAs, "we" where the system is the actor, possessive "your" in labels and menus, "Oops"/"Uh-oh".
- **S3 Buttons and CTAs.** 1–2 words, imperative verb first, sentence case, no end punctuation ("Create invoice").
  3 words is fine when the object needs naming ("Connect Google Calendar").
- **S4 Hints.** One short sentence at most, no full stop, no links, only when most people need it. Screen readers
  re-read hints on every visit to the field.
- **S5 Empty states.** A short title, 1–2 sentences on why it's empty and what will appear, exactly one primary action.
  Never repeat the title in the body.
- **S6 Sentences.** One idea each, 20–25 words maximum, about a US grade 7 reading level.
- **S7 Front-load.** Headings, list items, links and nav labels carry their meaning in the first ~11 characters. No
  "Introducing…", "Learn more about…", or a prefix every sibling shares.
- **S8 Toggles and settings.** Describe only what happens when it is on.
- **S9 Tooltips.** Optional extras only, never needed to finish a task, reachable by keyboard focus. No useful content,
  no tooltip. Keep tooltip bodies to roughly 60–130 characters (published caps vary; set by the surface).

## T — Convert to design (see `techniques.md` for the patterns and code)
- **T1** Explained interaction → a visible signifier (editable field styling, drag handle, ghost "+ Add" row).
- **T2** "Choose the best option…" → a preselected default that serves the person; delete questions whose answer the
  product already has (onboarding answers, account data, earlier choices).
- **T3** Format instructions → accept any format and normalize; else a mask or live preview; else a visible example.
- **T4** Rule paragraphs (password, handle, URL) → inline validation on blur, for hard fields only.
- **T5** Status sentences → badge (text plus color), count on the tab, avatar on the item.
- **T6** Labels next to values → merged label and value ("12 left", "3 overdue", "$4.2k this month"); de-emphasize
  any label that must stay.
- **T7** Tour or intro paragraph → empty state whose button is the first real action, with optional sample data.
- **T8** Section intros → a strong title plus grouping by proximity and spacing.
- **T9** "Click the button below to create an invoice" → a button that says "Create invoice".

## D — Disclosure and visually hidden text
- **D1** Content needed by few and not decision-critical goes behind one `<details>` / Radix Collapsible whose label
  says exactly what is inside ("How the score is calculated"), never "More" or "Details".
- **D2** One level only. Never nest disclosures, never hide content people must compare, never hide anything protected.
- **D3** A collapsed heading gets more specific, not shorter.
- **D4** `sr-only` text or `aria-label` keeps the accessible name of a conventional icon control (close, search, menu,
  more) after its visible word goes. Never for inputs, ambiguous icons, or primary navigation.

## I — Icons and signifiers
- **I1** Only home, print, search and close are near-universal. Every other icon keeps its visible text; a clock icon
  for "history" got zero clicks in testing. Primary navigation always keeps labels.
- **I2** Don't strip verbs from buttons and links on dense or unfamiliar screens: text is often the last signifier left.
- **I3** Never remove copy that reveals a hidden gesture (drag, swipe, long-press) unless a visible cue replaces it.

## L — Localization and layout
- **L1** Never fit a container to the shortened English. Use `min-w-*` and wrapping, not fixed widths. Short labels
  grow 2–3× in translation (German, Spanish, Japanese).
- **L2** Never abbreviate to save space ("Mgmt", "Acct", "Cfg").
- **L3** Whole sentences only, plurals as ICU (or the i18n library's plural forms), variants as ICU `select`. Shortening a string never
  turns it into fragments assembled in code.

## G — Guardrail check (run on the diff before reporting)
1. Every input has a visible label (P6, WCAG 3.3.2).
2. Every control's accessible name starts with its visible text (WCAG 2.5.3). Stale `aria-label`s were updated.
3. Every icon-only control has a name (D4), and it is a conventional icon (I1).
4. Links say where they go without the sentence around them (WCAG 2.4.4).
5. Errors still name the problem and the fix (P5, WCAG 3.3.1).
6. Nothing protected was collapsed, truncated, hidden or deleted (P1–P8).
7. No hidden gesture lost its cue (I3). No disclosure is nested or vague (D1–D3).
8. No fixed width was fitted to new copy (L1). Other locales were re-translated, or the report says they weren't.

## V — Verdict hygiene and validation
- **V1** No rule clearly applies → keep, log "kept: no rule matched".
- **V2** Recommend the validation the surface needs: a five-second test for first-visit screens, a cloze test (≥60%
  correct) for copy that has to teach, the GDS highlighter test for trust-sensitive flows, an A/B or holdout on
  activation, completion or payment near a commitment point. Never judge by clicks on the edited element.
- **V3** A number in a commit message or release note is "measured" only if a test produced it; otherwise "expected".
