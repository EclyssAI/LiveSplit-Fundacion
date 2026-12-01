# Design System: "Graded"

Direction and rationale: `CREATIVE_BRIEF.md`. This file is the build spec. Light theme only for the prototype; tokens
are named by meaning, so a dark set can be added later without renaming anything.

## 1. Fonts

- Package: **`@fontsource-variable/archivo`**. Verified with `npm view`: version 5.3.0. Axes: wght 100–900, wdth 62–125,
  ital. OpenType features checked in the latin file: `tnum`, `pnum`, `zero`, `case`, `frac`. Licence OFL-1.1.
- Import **`@fontsource-variable/archivo/wdth.css`** once, in `src/app/layout.tsx`. The default `index.css` has no width
  axis. The family name is `'Archivo Variable'`. Add no other font; there are no network font calls.
- Global: `font-feature-settings: "tnum" 0` on body text; turn `"tnum" 1` on for any element that shows money,
  quantities or dates. Order IDs use `"tnum" 1, "zero" 1` (slashed zero, so O and 0 can't be confused).

## 2. Tokens (paste into `src/app/globals.css` after `@import "tailwindcss";`)

```css
@theme {
  --font-sans: "Archivo Variable", ui-sans-serif, system-ui, sans-serif;

  /* surfaces & ink (contrast vs surface #FFF / canvas #ECEFF3) */
  --color-canvas: #ECEFF3;        /* app + page background ("acrylic") */
  --color-surface: #FFFFFF;       /* panels, tables, statements ("label") */
  --color-sunken: #F5F7FA;        /* table header, hover, code-like cells */
  --color-ink: #172131;           /* 16.2 / 14.0 : primary text, primary buttons, focus ring */
  --color-ink-2: #4A5568;         /* 7.5 / 6.5  : secondary text, fee labels */
  --color-ink-3: #5F6B7C;         /* 5.4 / 4.7  : metadata, zero amounts, placeholders */
  --color-line: #D4DAE2;          /* hairlines, dividers (decorative only) */
  --color-line-strong: #8A95A5;   /* 3.0 : input borders, dashed "estimated" outlines */

  /* money semantics: text AND chart use the same hue */
  --color-kept: #0A6B4A;          /* 6.5 : seller keeps / positive balance owed to seller */
  --color-kept-soft: #E6F4EE;
  --color-consignor: #2F55C8;     /* 6.5 : consignor share, consignor-owned items */
  --color-consignor-soft: #E9EEFB;
  --color-negative: #B3261E;      /* 6.5 : refunds, clawbacks, losses, errors */
  --color-negative-soft: #FCECEA;
  --color-fee: #7A8699;           /* 3.7 : chart fill only; fee TEXT uses ink-2 */
  --color-warning: #8A5A00;       /* 5.9 : needs review (text, icon) */
  --color-warning-soft: #FDF3D8;  /* warning text on this: 5.4 */

  /* type scale (ratio ~1.25; nothing below 14px) */
  --text-sm: 0.875rem;   --text-sm--line-height: 1.25rem;    /* 14/20 meta, pills, captions */
  --text-table: 0.9375rem; --text-table--line-height: 1.375rem; /* 15/22 table body */
  --text-base: 1rem;     --text-base--line-height: 1.5rem;   /* 16/24 body, inputs */
  --text-lg: 1.125rem;   --text-lg--line-height: 1.625rem;   /* 18 lead, drawer titles */
  --text-xl: 1.375rem;   --text-xl--line-height: 1.75rem;    /* 22 section headings */
  --text-2xl: 1.75rem;   --text-2xl--line-height: 2.125rem;  /* 28 page titles */
  --text-3xl: 2.25rem;   --text-3xl--line-height: 2.5rem;    /* 36 balance / You kept */
  --text-4xl: 3rem;      --text-4xl--line-height: 3.125rem;  /* 48 landing h2 */
  --text-5xl: 4.75rem;   --text-5xl--line-height: 4.5rem;    /* 76 landing hero (use clamp) */

  /* radii by hierarchy, not one radius everywhere */
  --radius-xs: 2px;   /* label strip, money chips, rail bars */
  --radius-sm: 6px;   /* buttons, inputs, drop zone */
  --radius-md: 10px;  /* panels, drawer, modal */
  /* pills: rounded-full */

  /* elevation: only floating layers get shadows; panels use 1px borders */
  --shadow-float: 0 1px 2px rgb(23 33 49 / 0.08), 0 8px 24px rgb(23 33 49 / 0.12);
  --shadow-drag: 0 2px 4px rgb(23 33 49 / 0.10), 0 16px 32px rgb(23 33 49 / 0.16);

  /* motion */
  --ease-out: cubic-bezier(0.25, 1, 0.5, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --motion-fast: 120ms;   /* hover/press colour, focus */
  --motion-base: 200ms;   /* drawer, toast, pill swap */
  --motion-tally: 420ms;  /* bar widths + number re-tally */
  --motion-hero: 2400ms;  /* landing hero sequence, total */
}
```

Type roles (define as `@utility`; font-stretch is the brand's main typographic gesture):
| Utility | Stretch / weight / tracking | Use |
|---|---|---|
| `type-display` | 125% / 780 / -0.02em, `text-wrap: balance` | Landing hero and h2, statement balance |
| `type-heading` | 112% / 650 / -0.01em | Page and section titles |
| `type-ui` | 100% / 450 (550 for labels and buttons) | Everything else |
| `type-figure` | 100% / 550, `tnum` | Money in tables |
| `type-figure-lg` | 112% / 720, `tnum`, -0.01em | You kept, Balance, rail totals |
| `type-dense` | 88% / 450, `tnum` | Tables below 768px, the hero CSV snippet |

Spacing: the Tailwind default 4px scale. Rhythm: 8 inside controls, 16 between related items, 24 between groups, 48
between page sections (96 on the landing). Content max widths: app 1200px; prose and forms 640px (about 70 characters).

## 3. Components

**Buttons.** Heights: 40px desktop, 44px on touch (`pointer: coarse`). Radius sm, label weight 550, sentence case,
verb first ("Export statement", never "Submit"). No trailing arrows.
- Variants: Primary (ink background, white text, hover `#2B3A52`); Secondary (surface, 1px line-strong border, ink
  text); Quiet (text only, underline on hover); Destructive (negative background, white text, only inside a confirm
  dialog). One primary per view.
- Loading keeps its width and the label changes to the progressive verb ("Exporting…"). Disabled is 50% opacity plus
  `aria-disabled`, with the reason in adjacent help text.

**Inputs.** Label above (14px/550), control 40px, 1px line-strong border, radius sm, help text below in ink-3.
- Error: 2px negative border, plus a message below starting with an inline 16px "!" icon. Linked through
  `aria-describedby` and `aria-invalid`.
- Percent input: right-aligned `tnum`, "%" suffix inside, accepts 0–100 with up to 2 decimals (basis points).

**Split control** (consignor share). Segmented presets `50/50 60/40 70/30 80/20` (consignor first) plus a "Custom %"
input, and a base select: "Sale price" (`gross`), "After platform fees" (`after_fees`), "After fees and item costs"
(`after_fees_and_costs`). The plain-language rule is spelled out under the control: "Marcus gets 70% of each sale after platform fees. You keep 30%."
Changes apply immediately; they are undoable from a toast and announced through a live region.

**File drop zone.** Full width of its column, min height 176px, radius sm.
- Idle: 1.5px dashed line-strong border, the text "Drop your Whatnot weekly orders CSV", and a secondary button
  "Choose file" (this is the real `<input type=file>` trigger, reachable by keyboard).
- Drag over: border goes solid 2px ink, background sunken, text becomes "Release to read {filename}", shadow-drag on the
  file ghost.
- Reading: row counter "Reading 1,204 rows…" (live region) and a thin ink progress line.
- Done: summary line "312 sales, 4 refunds, 1 cancelled. 3 rows need review." with "Review rows" as the next action.
- Wrong file type: "That's a .xlsx file. Export the report as CSV from Seller Hub, then drop it here."
- Multiple weeks may be dropped; each becomes an import batch.

**Table.** A real `<table>` with sticky header.
- Header: sunken background, 14px/550 ink-2, sentence case, `aria-sort` on sortable columns (sort control is a button
  inside the `th`).
- Rows: 44px min, hairline `line` dividers, no zebra stripes, hover sunken. A selected row gets a 2px ink inset bar on the
  left.
- Text columns left-aligned. Money and quantity columns right-aligned `type-figure`. The Order ID is the first column
  and opens the trace drawer.
- Row-level validation: an issue row gets a 3px warning (or negative) left bar plus an inline pill. When it is fixed, the
  bar fades out (`motion-base`) and the pill swaps to "Fixed". The row stays in place, so nothing jumps.

**Money cell.** Always `tnum`, right-aligned, on the column's shared right edge. Rules:
- Positive amount: ink. Positive balance owed to the consignor: consignor hue. Seller's kept total: kept hue.
- Negative: negative hue with a true minus sign `−$41.00` (U+2212). Colour is never the only signal.
- Zero: `$0.00` in ink-3.
- Estimated: prefix `≈`, a 1px dashed underline in line-strong, and the tooltip "Estimated from {fee model label}. Not in
  your file."
- Deductions in breakdowns are written as negatives (`−$148.32`), never in parentheses.

**Status pills** (14px/550, 24px high, rounded-full, icon plus word; never colour alone):
| Pill | Style | Meaning |
|---|---|---|
| From file | surface, 1px line-strong solid, ink-2, small check | Amount read from the CSV |
| Estimated | surface, 1px line-strong **dashed**, ink-2, `≈` | Computed by our fee model; file had no fee |
| Needs review | warning-soft, warning text, `!` | Row issue to resolve or accept |
| Refunded / Clawback | negative-soft, negative text, `↩` | Refund applied, including a late one from a later week |
| Consignor tag | consignor-soft, consignor text, tag text `[MK]` | Item owned by a consignor |

**Tabs.** Text tabs with a 2px ink underline on the active one; inactive tabs ink-2. `role=tablist`; arrow keys move
between tabs and Home/End jump. On mobile they scroll horizontally, never wrap.

**Toasts.** Top-right on desktop, top-center below the top bar on mobile (re-audit V2 m5: a bottom toast covered
payment forms and the sticky close/confirm bars). Surface, shadow-float, radius md, max one
visible. `aria-live=polite`; errors use `role=alert` and stay until dismissed. Success auto-hides after 6s and pauses on
hover or focus. The text mirrors the action: "Export statement" produces "Statement exported". Undo is offered after a
split change or a removal.

**Empty states.** One sentence that says what goes here, plus one action. No illustrations. Example: "No consignors yet.
Add one, or tag listings with [TAG] and we'll find them."

**Drawer / modal.**
- Drawer: right, 480px wide (mobile: bottom sheet up to 90vh), for the order trace (every amount for one Order ID, with
  source column names) and consignor settings. Modal: only for destructive actions (remove consignor, clear workspace).
- Both: focus trap, Esc closes, focus returns to the trigger, inert background, open transition of `motion-base`
  translate plus fade.

## 4. Data visualisation

**Split Rail (waterfall).** An SVG or CSS grid with three columns `[label 9rem][bar 1fr][value 8rem]`.
- Row order: Sold (`gross`); Platform fees (`fees`); Refunds (`refunds` + `unmatchedRefunds`); Seller-paid shipping
  (`sellerShipping`); Consignors (`consignorShare`); Item costs and expenses (`itemCosts` + `expenses`); Tips and other
  adjustments (signed); You kept (`estimatedProfit`). Rows that are zero are hidden. Sold, Fees, Refunds, Consignors and
  Kept always show.
- Steps must add up exactly to You kept. Take every step from the engine's `Totals`; the UI does no calculation of its own.
- Scale: 0 to Sold, linear. Deduction bars float from the previous running total. 1px dotted ink-3 connectors join each
  step's end to the next row. No axis or gridlines; every value is printed.
- Fills: Sold ink, Refunds negative, Fees fee-grey (estimated fees get a 45° hatch in the same hue), Consignors consignor,
  Kept kept. Bars are 20px high, radius xs, with 12px row gaps.
- Kept is negative: the bar extends left of a zero tick, in negative hue, labelled "You lost".
- Profit incomplete (own items missing cost): the Kept bar gets a dashed outline end and a "Needs review: 4 items have no
  cost" pill.
- Change: widths and positions transition `motion-tally` `ease-out`, and figures count to the new value over the same
  duration. Under `prefers-reduced-motion`, both update instantly.
- Accessibility: wrap in `<figure>` with a `<figcaption>` summary ("You kept $482.28 of $1,284.00 sold"). The rows are a
  real `<table>` styled as the rail, so screen readers get the numbers.

**Per-show bars.** One row per show, newest first: show name and date | a bar of Sold length (line-coloured track) with
the kept portion filled kept-green from the left | Sold and Kept as two right-aligned columns. A show with a loss shows
its bar outlined in negative with a minus value. Scale: shared across shows (largest Sold = 100%). Max 12 rows, then
"Show all".

## 5. Formatting rules

- **Currency:** USD, en-US, always 2 decimals, thousands separators. Format through `formatMoney` (`src/core/money.ts`),
  then replace a leading "-" with "−" for display. Exports keep the plain "-".
- **Signs and splits:** "+" only for deltas ("Balance changed +$12.60"). Splits read "70/30", consignor first, spelled
  out on first use on a screen ("Consignor 70%, you 30%"). Percentages from basis points: up to 2 decimals, trailing
  zeros trimmed ("72.5%").
- **Dates and periods:** dates "Nov 9, 2026"; periods "Nov 9 – 15, 2026" (en dash with thin spaces); shows as
  "{show name}, Nov 9".
- **Counts:** "312 sales", "1 refund" (singular and plural are handled).
- **Never round in the UI.** The parts of a split always add up to the total shown (the engine already guarantees this).

## 6. Accessibility rules (WCAG 2.2 AA)

- Contrast ratios are listed next to each token. Text tokens are at least 4.5:1 on surface and canvas. Chart fills and
  input borders are at least 3:1. `line` is decorative only.
- Focus: `outline: 2px solid var(--color-ink); outline-offset: 2px` on every interactive element, `:focus-visible` only.
  Never removed.
- Targets: at least 44×44px on coarse pointers and at least 24×24px everywhere.
- Never colour alone: pills have words and icons, negatives have "−", estimated values have "≈".
- Live recalculation is announced politely and debounced (500ms): "Marcus's balance is now $412.30."
- Structure: semantic landmarks, a skip link, one `h1` per page, `<table>` for tabular data, labelled form controls.
- Must survive 200% zoom and 320px reflow. `prefers-reduced-motion` turns off the hero sequence, the tallies and slides.
- Icons are inline SVG with `aria-hidden` next to text; icon-only buttons have an `aria-label`.

## 7. Responsive rules

- Built from a 390px base. Breakpoints: Tailwind defaults (`sm` 640, `md` 768, `lg` 1024, `xl` 1280).
- App shell:
  - From `lg`: left nav rail.
  - Below `lg`: a top bar with the workspace period, plus a bottom tab bar (Overview, Shows, Consignors, Orders), 56px
    high, safe-area padded.
- Tables below `md` become stacked rows (`<ul>` of `<li>`, same data, same order):
  - Line 1: title (2-line clamp) and primary money right-aligned.
  - Line 2: Order ID, date and pills.
  - A "Details" disclosure shows the remaining columns as a `<dl>`.
- The Split Rail keeps its rows. Below `sm` the label column shrinks to 6.5rem and `type-dense` is used. Values never
  wrap.
- Drawers become bottom sheets. The drop zone's "Choose file" button is primary on touch (drag and drop is desktop-only).
- Statement print stylesheet: surface background, no nav, label strip kept, rows unbroken across pages (`break-inside:
  avoid`).
