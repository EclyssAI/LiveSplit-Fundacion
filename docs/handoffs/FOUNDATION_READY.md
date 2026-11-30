# Foundation ready — tokens, layout, UI primitives

Status: READY. `npx tsc --noEmit` and `eslint src/components` pass.
Owner: frontend app agent. Landing agent: import from here, do not edit these files (ask in your report instead).

## Tokens (`src/app/globals.css`)
All tokens from DESIGN_SYSTEM.md §2 are in `@theme`, so Tailwind utilities exist for them:
- Colours: `bg-canvas bg-surface bg-sunken text-ink text-ink-2 text-ink-3 border-line border-line-strong`,
  `text-kept bg-kept-soft text-consignor bg-consignor-soft text-negative bg-negative-soft bg-fee text-warning bg-warning-soft`,
  plus `bg-ink-hover` (#2B3A52, primary hover).
- Type sizes: `text-sm text-table text-base text-lg text-xl text-2xl text-3xl text-4xl text-5xl` (line-heights included).
- Radii: `rounded-xs` (2px) `rounded-sm` (6px) `rounded-md` (10px) `rounded-full`. Shadows: `shadow-float`, `shadow-drag`.
- Motion vars: `var(--motion-fast|base|tally|hero)`, `var(--ease-out|ease-in-out)`; e.g. `duration-[var(--motion-tally)] ease-[var(--ease-out)]`.
- Type role utilities: `type-display` (125% / 780), `type-heading` (112% / 650), `type-ui`, `type-label` (550),
  `type-figure` (tnum 550), `type-figure-lg` (112% / 720 tnum), `type-dense` (88% tnum), `tnum`, `order-id` (tnum + slashed zero),
  `hatch-fee` (estimated-fee hatch fill). Helpers: `touch-target` (min 44px on coarse pointers), `no-print`.
- Global: `:focus-visible` 2px ink outline offset 2px; `prefers-reduced-motion` kills transitions/animations.
- Font: `@fontsource-variable/archivo/wdth.css` imported in `src/app/layout.tsx`; family `"Archivo Variable"` is `font-sans` (body default).

## Layout (`src/app/layout.tsx`)
`<html lang="en">`, body `bg-canvas text-ink`, title "LiveSplit — consignor statements from your Whatnot report".
No ToastProvider at root: wrap your own subtree in `<ToastProvider>` if you need toasts (the /app shell has its own).

## Primitives — `import { … } from "@/components/ui"` (or the individual file)

| Component | File | Props |
|---|---|---|
| `Button` | `ui/Button.tsx` | `variant?: "primary" \| "secondary" \| "quiet" \| "destructive"` (default secondary), `size?: "md" \| "sm"`, `loading?`, `loadingLabel?` (keeps width, e.g. "Exporting…"), `icon?`, + all `<button>` props. `type` defaults to "button". |
| `ButtonLink` | `ui/Button.tsx` | Next `<Link>` styled as a button: `href`, `variant?`, `size?`, + Link props (`data-testid`, `onClick`…). |
| `buttonClasses(variant, size, className?)` | `ui/Button.tsx` | Class string if you need button styling on another element. |
| `MoneyValue` | `ui/MoneyValue.tsx` | `cents: number` (engine cents), `tone?: "auto" \| "ink" \| "ink-2" \| "kept" \| "consignor" \| "negative" \| "muted"`, `deduction?` (show positive magnitude as "−$X"; coloured by `tone` — consignor blue, ink-2 for fees; tone "auto" = negative red, e.g. refunds), `estimated?` (≈ prefix + dashed underline + tooltip), `estimatedNote?`, `animate?` (420ms re-tally, instant on reduced motion), `signed?` ("+" on positives, deltas only), `size?: "table" \| "base" \| "lg" \| "xl" \| "3xl" \| "inherit"`, + span props. Uses `formatMoney` from `@/core`, U+2212 minus, zero in ink-3, negatives in negative hue. |
| `displayMoney(cents)` | `ui/MoneyValue.tsx` | String formatter (formatMoney + true minus) for inline copy. |
| `Pill` | `ui/Pill.tsx` | `kind: "file" \| "estimated" \| "review" \| "incomplete" \| "sample" \| "refund" \| "clawback" \| "consignor" \| "fixed" \| "complete" \| "neutral"`, `children?` (overrides the default word, e.g. "Incomplete — 4 items missing cost"), `plain?` (no icon). Defaults: From file / Estimated / Needs review / Incomplete / Sample data / Refunded / Clawback / Fixed / Complete. |
| `Field` | `ui/Field.tsx` | `label`, `help?`, `error?`, `hideLabel?`, `required?`, `className?`, `children: (ids) => ReactNode` — spread `ids` (`id`, `aria-describedby`, `aria-invalid`) onto the control. |
| `Input` / `Select` | `ui/Field.tsx` | Styled native `<input>` / `<select>` (all native props). Use inside `Field`. |
| `AffixInput` | `ui/Field.tsx` | Input with `prefix?` ("$") / `suffix?` ("%"), right-aligned tnum, `inputMode="decimal"`. |
| `SegmentedControl<T>` | `ui/SegmentedControl.tsx` | `label`, `hideLabel?`, `options: {value, label, description?}[]`, `value: T \| null`, `onChange(value)`, `size?: "md" \| "sm"`, `data-testid?`. Radio group; arrows/Home/End. |
| `Dialog` | `ui/Dialog.tsx` | `open`, `onClose`, `title`, `description?`, `children?`, `actions?`. Native `<dialog>.showModal()`: inert background, Esc, backdrop click, focus returns to trigger. |
| `ToastProvider` / `useToast()` | `ui/Toast.tsx` | `const toast = useToast(); toast({ message, tone?: "success" \| "error", action?: {label, onClick} })`. One visible; success auto-hides 6s (pauses on hover/focus); errors are `role=alert` and stay. |
| `SplitRail` | `ui/SplitRail.tsx` | All cents from the engine: `sold`, `fees`, `refunds`, `consignors`, `kept` (required); `sellerShipping?`, `itemCosts?`, `expenses?`, `tips?`, `otherAdjustments?` (optional rows, hidden at 0); `feesEstimated?`, `estimatedNote?`, `missingCostCount?`, `labels?: Partial<Record<RailStepKey,string>>`, `hide?: RailStepKey[]`, `caption?`, `testIds?: Partial<Record<RailStepKey,string>>`, `finalTone?: "kept" \| "consignor"`, `className?`. Keys: `sold fees refunds shipping consignors costs expenses tips other kept`. Animates bar widths + figures over 420ms on prop change; instant under reduced motion. No engine calls inside. |
| `useTally(target, enabled?)` | `ui/useTally.ts` | Hook returning an integer that counts to `target` over 420ms. |
| `cn(...)` | `ui/cn.ts` | Class join. |

### Landing hero example (no engine call needed if you feed it numbers you got from the engine)
```tsx
import { SplitRail } from "@/components/ui";
<SplitRail sold={t.gross} fees={t.fees.total} refunds={t.refunds} consignors={t.consignorShare}
  kept={t.estimatedProfit} feesEstimated={t.feesEstimated > 0} />
```
Changing `consignors`/`kept` props animates the re-split.

## Test ids the landing must provide (used by `tests/e2e/journey.spec.ts`)
`cta-demo` (link to `/app?demo=1`), `pricing-section`, `interest-form`, `interest-email`, `interest-submit`, `interest-success`.
