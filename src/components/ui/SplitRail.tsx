"use client";
import type { ReactNode } from "react";
import { cn } from "./cn";
import { displayMoney, MoneyValue } from "./MoneyValue";
import { Pill } from "./Pill";

export type RailStepKey =
  | "sold"
  | "fees"
  | "refunds"
  | "shipping"
  | "consignors"
  | "costs"
  | "expenses"
  | "tips"
  | "other"
  | "kept";

export interface SplitRailProps {
  /** Every amount is integer cents taken straight from the engine's Totals (or a ConsignorResult). */
  sold: number;
  /** Platform fees, positive magnitude (Totals.fees.total). */
  fees: number;
  /** Refunds, positive magnitude (Totals.refunds — already includes unmatched refunds). */
  refunds: number;
  /** Consignors' share, positive magnitude (Totals.consignorShare). */
  consignors: number;
  /** Final figure (Totals.estimatedProfit). May be negative ("You lost"). */
  kept: number;
  /** Optional rows, hidden when 0. */
  sellerShipping?: number;
  itemCosts?: number;
  expenses?: number;
  /** Signed: tips add, other adjustments may add or subtract. */
  tips?: number;
  otherAdjustments?: number;
  /** Fees were (partly) estimated: hatched bar, ≈ value, "Estimated" pill. */
  feesEstimated?: boolean;
  /** Tooltip for estimated fees, e.g. the fee model label. */
  estimatedNote?: string;
  /** Own items missing cost → dashed end on the kept bar + "Needs review" pill. 0/undefined = complete. */
  missingCostCount?: number;
  /** Row labels (defaults: "Sold", "Platform fees", "Refunds", "Consignors", "You kept"). */
  labels?: Partial<Record<RailStepKey, string>>;
  /** Hide rows even when non-zero (e.g. a consignor's slice has no "You kept"). */
  hide?: RailStepKey[];
  /** Figure caption; default "You kept $X of $Y sold". */
  caption?: ReactNode;
  /** data-testid per value cell, e.g. { sold: "kpi-sold" }. */
  testIds?: Partial<Record<RailStepKey, string>>;
  /** Accent hue for the final row: kept (default) or consignor (a consignor's slice). */
  finalTone?: "kept" | "consignor";
  className?: string;
}

type Step = {
  key: RailStepKey;
  label: string;
  /** displayed cents (as given by the engine) */
  value: number;
  /** visual bar geometry in cents-space */
  from: number;
  to: number;
  /** running position after this step (geometry, for the connector to the next row) */
  end: number;
  fill: string;
  tone: "ink" | "ink-2" | "negative" | "consignor" | "kept";
  deduction: boolean;
  signed?: boolean;
  estimated?: boolean;
};

/**
 * The signature horizontal waterfall: Sold → fees → refunds → consignors → You kept.
 * Pure presentation: it receives engine numbers; the only arithmetic is bar geometry (where
 * each bar starts and ends on screen). Widths and positions transition over 420ms and the
 * figures re-tally; both are instant under prefers-reduced-motion.
 * Rendered as a real <table> inside a <figure> so screen readers get every number.
 */
export function SplitRail({
  sold,
  fees,
  refunds,
  consignors,
  kept,
  sellerShipping = 0,
  itemCosts = 0,
  expenses = 0,
  tips = 0,
  otherAdjustments = 0,
  feesEstimated = false,
  estimatedNote,
  missingCostCount = 0,
  labels = {},
  hide = [],
  caption,
  testIds = {},
  finalTone = "kept",
  className,
}: SplitRailProps) {
  // Geometry only: running position of each floating bar.
  const steps: Step[] = [];
  let run = sold;
  const push = (
    key: RailStepKey,
    defLabel: string,
    amount: number,
    kind: "deduct" | "add",
    fill: string,
    tone: Step["tone"],
    always: boolean,
    extra: Partial<Step> = {},
  ) => {
    if (hide.includes(key)) return;
    if (!always && amount === 0) return;
    const start = run;
    const end = kind === "deduct" ? run - amount : run + amount;
    run = end;
    steps.push({
      key,
      label: labels[key] ?? defLabel,
      value: amount,
      from: Math.min(start, end),
      to: Math.max(start, end),
      end,
      fill,
      tone,
      deduction: kind === "deduct",
      ...extra,
    });
  };

  const soldStep: Step = {
    key: "sold",
    label: labels.sold ?? "Sold",
    value: sold,
    from: 0,
    to: sold,
    end: sold,
    fill: "bg-ink",
    tone: "ink",
    deduction: false,
  };
  push("fees", "Platform fees", fees, "deduct", feesEstimated ? "hatch-fee" : "bg-fee", "ink-2", true, { estimated: feesEstimated });
  push("refunds", "Refunds", refunds, "deduct", "bg-negative", "negative", true);
  push("shipping", "Shipping you paid", sellerShipping, "deduct", "bg-fee", "ink-2", false);
  push("consignors", "Consignors", consignors, "deduct", "bg-consignor", "consignor", true);
  push("costs", "Item costs", itemCosts, "deduct", "bg-ink-3", "ink-2", false);
  push("expenses", "Expenses", expenses, "deduct", "bg-ink-3", "ink-2", false);
  push("tips", "Tips", tips, "add", "bg-kept", "ink", false, { signed: true, deduction: false });
  if (otherAdjustments !== 0 && !hide.includes("other")) {
    const start = run;
    const end = run + otherAdjustments;
    run = end;
    steps.push({
      key: "other",
      label: labels.other ?? "Other adjustments",
      value: otherAdjustments,
      from: Math.min(start, end),
      to: Math.max(start, end),
      end,
      fill: "bg-ink-3",
      tone: "ink",
      deduction: false,
      signed: true,
    });
  }
  const loss = kept < 0;
  const keptStep: Step | null = hide.includes("kept")
    ? null
    : {
        key: "kept",
        label: labels.kept ?? (loss ? "You lost" : "You kept"),
        value: kept,
        from: Math.min(0, kept),
        to: Math.max(0, kept),
        end: kept,
        fill: loss ? "bg-negative" : finalTone === "consignor" ? "bg-consignor" : "bg-kept",
        tone: loss ? "negative" : finalTone,
        deduction: false,
      };
  const all = [soldStep, ...steps, ...(keptStep ? [keptStep] : [])];

  const min = Math.min(0, ...all.map((s) => s.from));
  const max = Math.max(1, sold, ...all.map((s) => s.to));
  const span = max - min || 1;
  const pct = (v: number) => ((v - min) / span) * 100;
  const zeroAt = pct(0);

  const captionText =
    caption ?? (loss ? `You lost ${displayMoney(kept)} on ${displayMoney(sold)} sold` : `You kept ${displayMoney(kept)} of ${displayMoney(sold)} sold`);

  return (
    <figure className={cn("w-full", className)}>
      <table className="w-full table-fixed border-separate border-spacing-0">
        <colgroup>
          <col className="w-[6.5rem] sm:w-[9rem]" />
          <col />
          <col className="w-[6.75rem] sm:w-[8.5rem]" />
        </colgroup>
        <thead className="sr-only">
          <tr>
            <th scope="col">Step</th>
            <th scope="col">Bar</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {all.map((s, i) => {
            const prev = i > 0 ? all[i - 1] : undefined;
            // connector x: where the previous step ended (its running total)
            const connectorX = prev ? pct(prev.end) : null;
            const isFinal = s.key === "kept";
            const left = pct(s.from);
            const width = Math.max(pct(s.to) - pct(s.from), s.value !== 0 ? 0.4 : 0);
            return (
              <tr key={s.key} className={cn(isFinal && "[&>*]:border-t [&>*]:border-line")}>
                <th
                  scope="row"
                  className={cn(
                    "py-1.5 pr-3 text-left align-middle text-sm sm:whitespace-nowrap sm:text-base",
                    isFinal ? "type-label pt-3 text-ink" : "type-ui text-ink-2 max-sm:type-dense",
                  )}
                >
                  <span className="block leading-tight">{s.label}</span>
                </th>
                <td className={cn("relative py-1.5 align-middle", isFinal && "pt-3")} aria-hidden>
                  <div className="relative h-5">
                    {connectorX !== null && !isFinal ? (
                      <span
                        className="absolute -top-3 h-3 border-l border-dotted border-ink-3 transition-[left] duration-[var(--motion-tally)] ease-[var(--ease-out)]"
                        style={{ left: `${connectorX}%` }}
                      />
                    ) : null}
                    {min < 0 ? (
                      <span className="absolute -inset-y-1 w-px bg-ink-3" style={{ left: `${zeroAt}%` }} />
                    ) : null}
                    <span
                      className={cn(
                        "absolute inset-y-0 rounded-xs transition-[left,width] duration-[var(--motion-tally)] ease-[var(--ease-out)]",
                        s.fill,
                      )}
                      style={{ left: `${left}%`, width: `${width}%` }}
                    />
                    {isFinal && missingCostCount > 0 && !loss ? (
                      <span
                        className="absolute inset-y-0 w-3 rounded-r-xs border border-l-0 border-dashed border-kept transition-[left] duration-[var(--motion-tally)] ease-[var(--ease-out)]"
                        style={{ left: `${left + width}%` }}
                      />
                    ) : null}
                  </div>
                </td>
                <td className={cn("whitespace-nowrap py-1.5 pl-3 text-right align-middle", isFinal && "pt-3")}>
                  <MoneyValue
                    cents={s.value}
                    animate
                    deduction={s.deduction}
                    signed={s.signed}
                    tone={s.tone}
                    estimated={s.estimated}
                    estimatedNote={estimatedNote}
                    size={isFinal ? "lg" : "inherit"}
                    className={cn(isFinal ? "type-figure-lg" : "text-sm sm:text-table max-sm:type-dense")}
                    data-testid={testIds[s.key]}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {feesEstimated || missingCostCount > 0 ? (
        <figcaption className="mt-3 flex flex-wrap items-center gap-2 text-sm text-ink-2">
          {feesEstimated ? <Pill kind="estimated">Fees estimated</Pill> : null}
          {missingCostCount > 0 ? (
            <Pill kind="review">
              Needs review: {missingCostCount} {missingCostCount === 1 ? "item has" : "items have"} no cost
            </Pill>
          ) : null}
          <span className="sr-only">{captionText}</span>
        </figcaption>
      ) : (
        <figcaption className="sr-only">{captionText}</figcaption>
      )}
    </figure>
  );
}
