import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

export type PillKind =
  | "file"
  | "estimated"
  | "review"
  | "incomplete"
  | "sample"
  | "refund"
  | "clawback"
  | "consignor"
  | "fixed"
  | "error"
  | "complete"
  | "neutral"
  | "closed"
  | "partial"
  | "paid";

const styles: Record<PillKind, string> = {
  file: "bg-surface text-ink-2 border border-line-strong",
  estimated: "bg-surface text-ink-2 border border-dashed border-line-strong",
  review: "bg-warning-soft text-warning",
  incomplete: "bg-warning-soft text-warning",
  sample: "bg-ink text-surface",
  refund: "bg-negative-soft text-negative",
  clawback: "bg-negative-soft text-negative",
  consignor: "bg-consignor-soft text-consignor",
  fixed: "bg-kept-soft text-kept",
  error: "bg-negative-soft text-negative",
  complete: "bg-kept-soft text-kept",
  neutral: "bg-sunken text-ink-2 border border-line",
  // Money state of a closed statement (SETTLEMENT_RULES §3): consignor / ink tones, never the amber of
  // "Needs review" / "Not final", which is about data completeness.
  closed: "bg-surface text-consignor border border-consignor",
  partial: "bg-consignor-soft text-consignor border border-consignor/40",
  paid: "bg-ink text-surface",
};

const defaults: Record<PillKind, string> = {
  file: "From file",
  estimated: "Estimated",
  review: "Needs review",
  incomplete: "Incomplete",
  sample: "Sample data",
  refund: "Refunded",
  clawback: "Clawback",
  consignor: "Consignor",
  fixed: "Fixed",
  error: "Not imported",
  complete: "Complete",
  neutral: "",
  closed: "Closed",
  partial: "Partially paid",
  paid: "Paid",
};

function Icon({ kind }: { kind: PillKind }) {
  const common = { width: 14, height: 14, viewBox: "0 0 16 16", fill: "none", "aria-hidden": true as const };
  switch (kind) {
    case "file":
    case "fixed":
    case "complete":
    case "paid":
      return (
        <svg {...common}>
          <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "estimated":
      return (
        <span aria-hidden className="text-[0.95em] leading-none">
          ≈
        </span>
      );
    case "review":
    case "incomplete":
    case "error":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 4.5v4.25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="8" cy="11.25" r="1" fill="currentColor" />
        </svg>
      );
    case "refund":
    case "clawback":
      return (
        <span aria-hidden className="leading-none">
          ↩
        </span>
      );
    case "closed":
      return (
        <svg {...common}>
          <rect x="3.5" y="7" width="9" height="6.5" rx="1" stroke="currentColor" strokeWidth="1.5" />
          <path d="M5.5 7V5.25a2.5 2.5 0 015 0V7" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "partial":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="5.75" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 2.25a5.75 5.75 0 010 11.5z" fill="currentColor" />
        </svg>
      );
    case "sample":
      return (
        <svg {...common}>
          <rect x="2.5" y="3" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M5 6.5h6M5 9.5h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}

export interface PillProps extends Omit<ComponentProps<"span">, "children"> {
  kind: PillKind;
  /** Overrides the default word (e.g. "Incomplete — 4 items missing cost", "[MR]"). */
  children?: ReactNode;
  /** Hide the icon (e.g. for a consignor tag). */
  plain?: boolean;
}

/** Status pill: icon plus word, never colour alone. 24px high, 14px/550. */
export function Pill({ kind, children, plain = false, className, ...rest }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-sm type-label",
        styles[kind],
        className,
      )}
      {...rest}
    >
      {plain || kind === "consignor" ? null : <Icon kind={kind} />}
      {children ?? defaults[kind]}
    </span>
  );
}
