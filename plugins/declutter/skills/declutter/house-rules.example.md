# Declutter house rules

<!--
Copy this file to `.claude/declutter.md` in your project and fill in what applies. /declutter reads it before
every run, and these rules override its cutting rules. Delete any section you don't need.
-->

## Names that never change
Product and feature names, plan names, persona names. Never shortened, abbreviated or reworded.
- Acme Insights, Acme Flows, Pro plan, Team plan
- Third parties by full name: Google Calendar, Microsoft Outlook

## Where the code lives
- Base branch to read and branch from: `main`
- Surfaces: `app/**/page.tsx`, `src/features/**`
- Skip (deprecated): `src/legacy/**`
- UI primitives: `components/ui/` (shadcn/ui). There is no Accordion; use `<details>`.
- Design system and theme tokens: `app/globals.css`, Tailwind `theme.extend`

## i18n
- English catalog: `messages/en/` (next-intl, one file per namespace)
- Translate changed keys: `npm run i18n:translate -- --only <namespace> --dry-run`, then without `--dry-run`
- Checks: `npm run test:i18n`

## Extra protected copy
Treat these like rules P1–P8: never cut, only propose.
- Anything under `src/features/billing/**` and `src/features/consent/**`
- Integration permission scopes ("what Acme can read in your Gmail")
- Any copy that says what the assistant did, will do, or is waiting on approval for

## Mockup theme
Colors and font for the review mockup, so it reads as your app.
- bg `#0f1115`, card `#171a21`, text `#e7e9ee`, muted `#8b93a3`, accent `#5b8cff`, font `Inter`

## Before a PR
- Run `/qa` (or the team's QA step) on the changed page.
- Add one entry to `CHANGELOG.md` if the screen changed visibly.
