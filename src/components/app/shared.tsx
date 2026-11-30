"use client";
import { BASE_LABELS, SELF_OWNER, type Consignor, type Ledger, type SplitBase, type Workspace } from "@/core";
import { MoneyValue, Pill } from "@/components/ui";
import { formatPeriod, splitLabel } from "./format";

export const BASE_SHORT: Record<SplitBase, string> = {
  gross: "on sale price",
  after_fees: "after fees",
  after_fees_and_costs: "after fees and costs",
};

export const BASE_OPTIONS: { value: SplitBase; label: string }[] = [
  { value: "gross", label: "Sale price" },
  { value: "after_fees", label: "After platform fees" },
  { value: "after_fees_and_costs", label: "After fees and item costs" },
];

/** "70/30 after fees" */
export function ruleShort(c: Consignor): string {
  return `${splitLabel(c.rule.consignorBps)} ${BASE_SHORT[c.rule.base]}`;
}

/** "Marcus gets 70% of each sale, worked out on sale price minus refunds and platform fees. You keep 30%." */
export function ruleSentence(c: Consignor): string {
  const [cp, sp] = splitLabel(c.rule.consignorBps).split("/");
  const first = c.name.replace(/\s*\(sample\)$/, "").split(" ")[0] ?? c.name;
  return `${first} gets ${cp}% of each sale, worked out on ${BASE_LABELS[c.rule.base].toLowerCase()}. You keep ${sp}%.`;
}

export function ownerNameFn(ws: Workspace): (id: string) => string {
  const map = new Map(ws.consignors.map((c) => [c.id, c.name]));
  return (id: string) => (id === SELF_OWNER ? "You" : (map.get(id) ?? "Unknown"));
}

export function periodOf(ledger: Ledger): string | null {
  return formatPeriod(ledger.lines.map((l) => l.line.date));
}

/** Balance with clawback treatment: negative = deduct from next payout. */
export function BalanceValue({
  cents,
  size = "inherit",
  testId,
  animate = false,
}: {
  cents: number;
  size?: "inherit" | "table" | "lg" | "xl" | "3xl";
  testId?: string;
  animate?: boolean;
}) {
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-2">
      <MoneyValue cents={cents} tone="consignor" size={size} data-testid={testId} animate={animate} />
      {cents < 0 ? <Pill kind="clawback">Clawback: deduct from next payout</Pill> : null}
    </span>
  );
}

/** Profit completeness: never present profit as final when costs are missing. */
export function ProfitStatus({ complete, missing }: { complete: boolean; missing: number }) {
  return complete ? (
    <Pill kind="complete" data-testid="profit-status">
      All item costs in
    </Pill>
  ) : (
    <Pill kind="incomplete" data-testid="profit-status">
      Incomplete — {missing} {missing === 1 ? "item" : "items"} missing cost
    </Pill>
  );
}
