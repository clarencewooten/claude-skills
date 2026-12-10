# Replacing sentences with interface

Each row: the copy it replaces, the design that carries the meaning instead, and how to build it here. Order is rough
priority: the higher it is, the more copy it removes. Build with the project's own UI primitives (the house rules say
where they live). The examples use Tailwind and shadcn/ui-style components; if a primitive is missing (Badge,
Collapsible), use the plain patterns below rather than adding a dependency.

| Rule | Copy it replaces | Interface that replaces it |
|---|---|---|
| T1 | "Click to edit", "Drag to reorder", "You can add more" | Field that looks editable on hover/focus; a grip handle; a ghost "+ Add" row at the end of the list |
| T2 | "Choose the option that best fits you" | Preselected default from what the product already knows (onboarding answers, account data, earlier choices); drop the question if inferable |
| T3 | "Enter your phone number in the format…" | A phone input that accepts any format and normalizes on blur; a live preview of the result ("example.com/acme") |
| T4 | Password/handle/URL rule paragraphs | Inline validation on blur, only for fields people get wrong; never before typing starts |
| T5 | "This task is overdue and assigned to Ana" | Status badge (text plus color), count on the tab, avatar on the row |
| T6 | "Status: Connected", "In stock: 12" | Merged label and value ("Connected", "12 left"); a label that must stay goes smaller and quieter |
| T7 | Welcome tour, intro paragraph on an empty list | Empty state: what will appear here, one primary action that starts the real work, optional sample data |
| T8 | "Here you can manage your…" section intro | Clear section title, related controls grouped by spacing, the data itself |
| T9 | "Click the button below to create an invoice" | A button that says "Create invoice" |
| C3 | Helper text restating the label | Nothing. Delete it |
| C5 | "Pro tip" box | The one fact, folded into the label, placeholder example, or default |
| D1 | Long explanation of a rarely used setting | One disclosure with a specific label |
| D4 | Visible "Close" next to an × | `sr-only` name on the icon button |

## Patterns

**Disclosure (D1–D3).** Native, keyboard-operable, no dependency. The label says exactly what is inside.
```tsx
<details className="group text-sm">
  <summary className="cursor-pointer list-none text-muted-foreground hover:text-foreground">
    {t('howScoreIsCalculated')}{/* "How the score is calculated", never "More" */}
  </summary>
  <div className="mt-2 text-muted-foreground">{t('howScoreIsCalculatedBody')}</div>
</details>
```

**Status badge (T5).** Text and color together: color alone fails WCAG 1.4.1.
```tsx
<span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
  <span aria-hidden className="size-1.5 rounded-full bg-current" />
  {t('status.overdue')}
</span>
```

**Merged label and value (T6).** One ICU string, not a label plus a value.
```json
{ "seatsLeft": "{count, plural, one {# seat left} other {# seats left}}" }
```

**Quiet label that must stay (T6).**
```tsx
<div>
  <div className="text-xs text-muted-foreground">{t('monthlyRevenue')}</div>
  <div className="text-2xl font-semibold tabular-nums">{format.number(mrr, { style: 'currency', currency: 'USD' })}</div>
</div>
```

**Empty state (T7, S5).** Title, one or two sentences, one action. The action is the first real step, not a tour.
```tsx
<div className="flex flex-col items-center gap-2 py-12 text-center">
  <h3 className="text-base font-medium">{t('empty.title')}</h3>      {/* "No invoices yet" */}
  <p className="max-w-sm text-sm text-muted-foreground">{t('empty.body')}</p> {/* "Invoices you send appear here." */}
  <Button className="mt-2" onClick={onCreate}>{t('empty.cta')}</Button>  {/* "Create invoice" */}
</div>
```

**Icon control with a hidden name (D4).** Only for conventional icons in conventional places.
```tsx
<Button variant="ghost" size="icon" onClick={onClose}>
  <X className="size-4" aria-hidden />
  <span className="sr-only">{t('close')}</span>
</Button>
```

**Example instead of instructions (T3).** A visible example sits outside the field; a placeholder is never the
only place a format lives, because it disappears on typing and reads as a prefilled value.
```tsx
<label className="text-sm font-medium" htmlFor="site">{t('website')}</label>
<Input id="site" inputMode="url" placeholder="acme.com" onBlur={(e) => setSite(normalizeUrl(e.target.value))} />
```

**Text that may grow in translation (L1).**
```tsx
<Button className="min-w-24 whitespace-normal">{t('connect')}</Button>   {/* not w-24 */}
```

## What good looks like
Linear's 2024 redesign is the closest published model: less chrome, less accent color, simpler headers, hierarchy
doing the work of labels. Apple's onboarding guidance states the goal: people understand the app by using it, and any
teaching happens in context, briefly, and optionally.
