"use client";
import Link from "next/link";
import type { ConsignorStatements } from "@/core";
import { Button, buttonClasses, cn, displayMoney } from "@/components/ui";
import { formatDate, plural } from "./format";

export type StepState = "done" | "current" | "todo";
export type StepKey = "import" | "review" | "close" | "share" | "pay";

export interface LoopStep {
  key: StepKey;
  label: string;
  detail: string;
  state: StepState;
}

/**
 * Second track (audit V2 M1): Share and Record payment belong to the LATEST CLOSED statement, not to
 * the draft. Only the latest closed statement can have money still to pay (earlier ones are carried
 * into it), so one chip is enough. Engine values only.
 */
export interface PaymentTrack {
  /** latest closed statement number, or null when nothing is closed yet */
  number: number | null;
  /** due: money still to pay on it; done: paid (or nothing was due); none: nothing closed */
  state: "due" | "done" | "none";
  remaining: number;
  partial: boolean;
}

/**
 * Where this consignor is in the weekly loop, as two tracks:
 * - the draft: Import (nothing in it yet) → Review (blockers) → Close
 * - the latest closed statement: Share / Record payment, due while it has `remaining > 0`
 */
export function loopSteps(st: ConsignorStatements, ack: boolean): { steps: LoopStep[]; pay: PaymentTrack } {
  const d = st.draft;
  const last = st.closed[st.closed.length - 1] ?? null;
  const hard = d.blockers.filter((b) => !b.acknowledgeable).length;
  const soft = d.blockers.filter((b) => b.acknowledgeable).length;
  const needsReview = hard > 0 || (soft > 0 && !ack);
  // Payments alone never make a statement closable (they carry to the next one).
  const hasEntries = d.entries.length > 0;

  const current: StepKey = !hasEntries ? "import" : needsReview ? "review" : "close";
  const order: StepKey[] = ["import", "review", "close"];
  const idx = order.indexOf(current);
  const state = (k: StepKey): StepState => {
    const i = order.indexOf(k);
    return i < idx ? "done" : i === idx ? "current" : "todo";
  };

  const steps: LoopStep[] = [
    {
      key: "import",
      label: "Import",
      state: state("import"),
      detail: hasEntries
        ? d.entries.length
          ? `${plural(d.entries.length, "entry", "entries")} through ${formatDate(d.periodEnd, { year: false })}`
          : `${plural(d.payouts.length, "payment")} since the last close`
        : "Add this week's report",
    },
    {
      key: "review",
      label: "Review",
      state: state("review"),
      detail: !hasEntries ? "Nothing to check yet" : needsReview ? `${plural(new Set(d.blockers.map((b) => b.lineId)).size, "item")} to check` : "Nothing missing",
    },
    {
      key: "close",
      label: "Close",
      state: state("close"),
      detail: hasEntries ? `Statement #${d.number}` : "Nothing to close",
    },
  ];

  const pay: PaymentTrack = last
    ? { number: last.number, state: last.remaining > 0 ? "due" : "done", remaining: last.remaining, partial: last.status === "PARTIALLY_PAID" }
    : { number: null, state: "none", remaining: 0, partial: false };
  return { steps, pay };
}

function StepMark({ n, state }: { n: number; state: StepState }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-full text-sm type-figure",
        state === "done" && "bg-ink text-surface",
        state === "current" && "border-2 border-ink bg-surface text-ink",
        state === "todo" && "border border-line-strong bg-surface text-ink-3",
      )}
    >
      {state === "done" ? (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        n
      )}
    </span>
  );
}

const ACTION: Partial<Record<StepKey, string>> = {
  import: "Import this week's report",
  review: "Review what's missing",
};

const STATE_WORD: Record<StepState, string> = { done: "done", current: "current step", todo: "not yet" };

/** "#1: $14.20 still to pay" + Share / Record payment, linked to the latest closed statement. */
function PaymentChip({ pay, onGo, compact = false }: { pay: PaymentTrack; onGo: (k: StepKey) => void; compact?: boolean }) {
  const due = pay.state === "due";
  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        compact ? "border-t border-line px-4 py-3" : "h-full justify-center border-l border-line px-4 py-3",
        due && "bg-consignor-soft",
      )}
      data-testid="due-chip"
      data-state={pay.state}
    >
      {pay.number === null ? (
        <p className="text-sm text-ink-3">
          <span className="type-label text-ink-2">Share · Record payment</span>
          <span className="block">Start once statement #1 is closed.</span>
        </p>
      ) : (
        <>
          <p className={cn("text-base", due ? "text-consignor" : "text-ink-2")}>
            <span className="type-label">Statement #{pay.number}: </span>
            <span className="tnum">
              {due ? `${displayMoney(pay.remaining)} still to pay` : "paid in full"}
            </span>
            {due && pay.partial ? <span className="text-sm text-ink-2"> (part paid)</span> : null}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={due ? "secondary" : "quiet"} onClick={() => onGo("share")} data-testid="step-share" data-state={due ? "current" : "done"}>
              Share #{pay.number}
            </Button>
            {due ? (
              <Button size="sm" variant="primary" onClick={() => onGo("pay")} data-testid="step-pay" data-state="current">
                Record payment
              </Button>
            ) : (
              <span className="inline-flex h-8 items-center gap-1.5 text-sm text-ink-2" data-testid="step-pay" data-state="done">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
                  <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Payment recorded
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Two tracks. Draft: Import → Review → Close (desktop: three linked steps on a rail; below md a compact
 * "Step 2 of 3" line). Latest closed statement: a chip with what's still to pay and Share / Record payment.
 * On mobile the draft's sticky close bar is the Close action, so the stepper shows no second "close" button.
 */
export function LoopStepper({ steps, pay, onGo }: { steps: LoopStep[]; pay: PaymentTrack; onGo: (k: StepKey) => void }) {
  const currentIdx = Math.max(
    0,
    steps.findIndex((s) => s.state === "current"),
  );
  const current = steps[currentIdx];
  const action = current ? ACTION[current.key] : undefined;
  return (
    <nav aria-label="Weekly statement steps" className="no-print overflow-hidden rounded-md border border-line bg-surface" data-testid="loop-stepper">
      {/* compact (mobile) */}
      <div className="md:hidden">
        <div className="flex flex-col gap-2 px-4 py-3" data-testid="loop-progress">
          <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-base">
            <span className="type-label">
              This week, step {currentIdx + 1} of {steps.length}: {current?.label}
            </span>
            <span className="text-sm text-ink-2">{current?.detail}</span>
          </p>
          {current && action ? (
            current.key === "import" ? (
              <Link href="/app/import" className={cn(buttonClasses("primary", "md"), "w-full")} data-testid="loop-action">
                {action}
              </Link>
            ) : (
              <button type="button" onClick={() => onGo(current.key)} className={cn(buttonClasses("secondary", "md"), "w-full")} data-testid="loop-action">
                {action}
              </button>
            )
          ) : null}
          <ol className="grid grid-cols-3 gap-1" aria-label="Progress">
            {steps.map((s) => (
              <li key={s.key} className={cn("h-1.5 rounded-full", s.state === "done" ? "bg-ink" : s.state === "current" ? "bg-ink/45" : "bg-line")}>
                <span className="sr-only">
                  {s.label}: {STATE_WORD[s.state]}
                </span>
              </li>
            ))}
          </ol>
        </div>
        {pay.number !== null ? <PaymentChip pay={pay} onGo={onGo} compact /> : null}
      </div>
      {/* full (desktop) */}
      <div className="hidden md:grid md:grid-cols-[minmax(0,1fr)_minmax(17rem,24rem)]">
        <ol className="grid grid-cols-3" aria-label="This week's draft">
          {steps.map((s, i) => {
            const inner = (
              <>
                <span className="flex items-center gap-2.5">
                  <StepMark n={i + 1} state={s.state} />
                  <span className={cn("text-base", s.state === "todo" ? "text-ink-2" : "type-label text-ink")}>{s.label}</span>
                </span>
                <span className={cn("mt-1 block pl-[2.375rem] text-sm tnum", s.state === "current" ? "text-ink" : "text-ink-3")}>{s.detail}</span>
                <span className="sr-only">, {STATE_WORD[s.state]}</span>
              </>
            );
            const cls = cn(
              "relative flex h-full flex-col px-4 py-3.5 text-left transition-colors duration-[var(--motion-fast)] hover:bg-sunken",
              s.state === "current" && "shadow-[inset_0_-2px_0_var(--color-ink)]",
            );
            return (
              <li key={s.key} className={cn("min-w-0", i > 0 && "border-l border-line")} data-testid={`step-${s.key}`} data-state={s.state}>
                {s.key === "import" ? (
                  <Link href="/app/import" className={cls} aria-current={s.state === "current" ? "step" : undefined}>
                    {inner}
                  </Link>
                ) : (
                  <button type="button" onClick={() => onGo(s.key)} className={cn(cls, "w-full")} aria-current={s.state === "current" ? "step" : undefined}>
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        <PaymentChip pay={pay} onGo={onGo} />
      </div>
    </nav>
  );
}
