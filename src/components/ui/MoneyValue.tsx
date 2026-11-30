"use client";
import { formatMoney } from "@/core";
import type { ComponentProps } from "react";
import { cn } from "./cn";
import { useTally } from "./useTally";

/** Display formatting only: true minus sign (U+2212) for screen; exports keep "-". */
export function displayMoney(cents: number): string {
  return formatMoney(cents).replace(/^-/, "−");
}

export type MoneyTone = "auto" | "ink" | "ink-2" | "kept" | "consignor" | "negative" | "muted";

export interface MoneyValueProps extends Omit<ComponentProps<"span">, "children"> {
  /** Integer cents, straight from the engine. */
  cents: number;
  /**
   * auto (default): negative → negative hue, zero → ink-3, positive → ink.
   * kept / consignor: semantic hue for positive values (true negatives still turn negative).
   * With `deduction`, the tone colours the "−$X" (auto = negative hue, e.g. refunds).
   */
  tone?: MoneyTone;
  /** Show a positive engine magnitude as a deduction: "−$148.32" (display sign only). */
  deduction?: boolean;
  /** Prefix ≈, dashed underline and a tooltip. */
  estimated?: boolean;
  /** Tooltip text for estimated values. */
  estimatedNote?: string;
  /** Count to new values over 420ms (instant with reduced motion). */
  animate?: boolean;
  /** Adds an explicit "+" to positive values (deltas only). */
  signed?: boolean;
  size?: "table" | "base" | "lg" | "xl" | "3xl" | "inherit";
}

const sizeClass = {
  table: "text-table type-figure",
  base: "text-base type-figure",
  lg: "text-lg type-figure",
  xl: "text-xl type-figure-lg",
  "3xl": "text-3xl type-figure-lg",
  inherit: "type-figure",
} as const;

/** Tabular, sign-correct money. Formatting goes through formatMoney from @/core. */
export function MoneyValue({
  cents,
  tone = "auto",
  deduction = false,
  estimated = false,
  estimatedNote,
  animate = false,
  signed = false,
  size = "inherit",
  className,
  ...rest
}: MoneyValueProps) {
  const shown = useTally(cents, animate);
  const display = deduction && shown !== 0 ? -Math.abs(shown) : shown;
  const negative = display < 0;
  const zero = display === 0;

  // Deductions take the segment's semantic tone (consignor blue, fee ink-2…); red is reserved for
  // genuinely negative results, or deductions with tone "auto" (refunds, clawbacks).
  const toneIsSemantic = tone !== "auto";
  let color: string;
  if (zero) color = "text-ink-3";
  else if (deduction && !toneIsSemantic) color = "text-negative";
  else if (negative && !deduction && tone !== "ink-2" && tone !== "muted") color = "text-negative";
  else
    color = {
      auto: "text-ink",
      ink: "text-ink",
      "ink-2": "text-ink-2",
      kept: "text-kept",
      consignor: "text-consignor",
      negative: "text-negative",
      muted: "text-ink-3",
    }[tone];

  let text = displayMoney(display);
  if (signed && display > 0) text = `+${text}`;

  return (
    <span
      className={cn(
        "whitespace-nowrap tnum",
        sizeClass[size],
        color,
        estimated && "underline decoration-dashed decoration-line-strong decoration-1 underline-offset-4",
        className,
      )}
      title={estimated ? (estimatedNote ?? "Estimated. Not in your file.") : undefined}
      {...rest}
    >
      {estimated ? (
        <>
          <span aria-hidden>≈</span>
          <span className="sr-only">approximately </span>
        </>
      ) : null}
      {text}
    </span>
  );
}
