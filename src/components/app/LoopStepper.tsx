"use client";
import Link from "next/link";
import type { ConsignorStatements } from "@/core";
import { buttonClasses, cn, displayMoney } from "@/components/ui";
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
 * Where this consignor is in the weekly loop. Display logic only (counts and engine statuses):
 * - the latest closed statement still unpaid and nothing new in the draft → Share / Record payment
 * - otherwise the draft: Import (no entries yet) → Review (blockers) → Close
 */
export function loopSteps(st: ConsignorStatements, ack: boolean): { steps: LoopStep[]; focus: number | null } {
  const d = st.draft;
  const last = st.closed[st.closed.length - 1];
  const hard = d.blockers.filter((b) => !b.acknowledgeable).length;
  const soft = d.blockers.filter((b) => b.acknowledgeable).length;
  const needsReview = hard > 0 || (soft > 0 && !ack);
  const hasEntries = d.entries.length > 0;
  const unpaid = last && last.status !== "PAID" ? last : null;

  let current: StepKey;
  if (!hasEntries && unpaid) current = unpaid.status === "CLOSED" ? "share" : "pay";
  else if (!hasEntries) current = "import";
  else if (needsReview) current = "review";
  else current = "close";

  const order: StepKey[] = ["import", "review", "close", "share", "pay"];
  const idx = order.indexOf(current);
  const state = (k: StepKey): StepState => {
    const i = order.indexOf(k);
    return i < idx ? "done" : i === idx ? "current" : "todo";
  };
  const shareAbout = !hasEntries && unpaid ? unpaid : null;

  const steps: LoopStep[] = [
    {
      key: "import",
      label: "Import",
      state: state("import"),
      detail: hasEntries ? `${plural(d.entries.length, "entry", "entries")} through ${formatDate(d.periodEnd, { year: false })}` : "Add this week's report",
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
      detail: hasEntries ? `Statement #${d.number}` : last ? `#${last.number} closed` : "Nothing to close",
    },
    {
      key: "share",
      label: "Share",
      state: state("share"),
      detail: shareAbout ? `PDF, CSV or text of #${shareAbout.number}` : "After closing",
    },
    {
      key: "pay",
      label: "Record payment",
      state: state("pay"),
      detail: shareAbout ? `${displayMoney(shareAbout.remaining)} still to pay` : last?.status === "PAID" && !hasEntries ? `#${last.number} paid` : "After closing",
    },
  ];
  return { steps, focus: shareAbout ? shareAbout.number : null };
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

const ACTION: Record<StepKey, string> = {
  import: "Import this week's report",
  review: "Review what's missing",
  close: "Go to close",
  share: "Share the statement",
  pay: "Record payment",
};

const STATE_WORD: Record<StepState, string> = { done: "done", current: "current step", todo: "not yet" };

/**
 * Import → Review → Close → Share → Record payment. Desktop: five linked steps on a rail.
 * Below md: a compact progress line ("Step 3 of 5: Close") with five segments.
 */
export function LoopStepper({ steps, onGo }: { steps: LoopStep[]; onGo: (k: StepKey) => void }) {
  const currentIdx = Math.max(
    0,
    steps.findIndex((s) => s.state === "current"),
  );
  const current = steps[currentIdx];
  return (
    <nav aria-label="Weekly statement steps" className="no-print rounded-md border border-line bg-surface" data-testid="loop-stepper">
      {/* compact (mobile) */}
      <div className="flex flex-col gap-2 px-4 py-3 md:hidden" data-testid="loop-progress">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-base">
          <span>
            <span className="type-label">
              Step {currentIdx + 1} of {steps.length}: {current?.label}
            </span>
          </span>
          <span className="text-sm text-ink-2">{current?.detail}</span>
        </p>
        {current && current.state === "current" ? (
          current.key === "import" ? (
            <Link href="/app/import" className={cn(buttonClasses("primary", "md"), "w-full")} data-testid="loop-action">
              {ACTION[current.key]}
            </Link>
          ) : (
            <button type="button" onClick={() => onGo(current.key)} className={cn(buttonClasses("primary", "md"), "w-full")} data-testid="loop-action">
              {ACTION[current.key]}
            </button>
          )
        ) : null}
        <ol className="grid grid-cols-5 gap-1" aria-label="Progress">
          {steps.map((s) => (
            <li key={s.key} className={cn("h-1.5 rounded-full", s.state === "done" ? "bg-ink" : s.state === "current" ? "bg-ink/45" : "bg-line")}>
              <span className="sr-only">
                {s.label}: {STATE_WORD[s.state]}
              </span>
            </li>
          ))}
        </ol>
      </div>
      {/* full (desktop) */}
      <ol className="hidden grid-cols-5 md:grid">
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
    </nav>
  );
}
