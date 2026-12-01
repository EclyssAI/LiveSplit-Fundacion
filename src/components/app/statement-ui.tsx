"use client";
/**
 * Shared pieces of the weekly settlement loop: status / entry pills, the entries table used by the
 * draft and by closed snapshots, and the plain-text summary for sharing. Display only: every amount
 * comes from the engine (StatementView / DraftStatement / ClosedStatementView).
 */
import { bpsToPercentString, type ClosedStatementView, type ConsignorStatements, type EntryKind, type SettlementEntry, type SettlementStatus, type StatementView } from "@/core";
import { cn, displayMoney, MoneyValue, Pill, type PillKind } from "@/components/ui";
import { formatDate, formatRange, plural } from "./format";
import { BASE_SHORT } from "./shared";

export const STATUS_WORD: Record<SettlementStatus, string> = {
  DRAFT: "Draft",
  NEEDS_REVIEW: "Needs review",
  CLOSED: "Closed",
  PARTIALLY_PAID: "Partially paid",
  PAID: "Paid",
};

const STATUS_KIND: Record<SettlementStatus, PillKind> = {
  DRAFT: "neutral",
  NEEDS_REVIEW: "review",
  CLOSED: "closed",
  PARTIALLY_PAID: "partial",
  PAID: "paid",
};

export function StatusPill({ status, className, testId, label }: { status: SettlementStatus; className?: string; testId?: string; label?: string }) {
  return (
    <Pill kind={STATUS_KIND[status]} plain={status === "DRAFT"} className={className} data-testid={testId} data-status={status}>
      {label ?? STATUS_WORD[status]}
    </Pill>
  );
}

/** Distinct items the draft still needs checked (hard + soft blockers). Count only, no money. */
export function blockerItems(d: ConsignorStatements["draft"]): number {
  return new Set(d.blockers.map((b) => b.lineId)).size;
}

/** "Needs review: 3 items" for a draft with blockers, otherwise the plain status word. */
export function draftStatusLabel(d: ConsignorStatements["draft"]): string {
  return d.status === "NEEDS_REVIEW" ? `Needs review: ${plural(blockerItems(d), "item")}` : STATUS_WORD[d.status];
}

/**
 * Number of the later statement an unpaid balance was carried into (engine field `carriedTo`), or null.
 * Read defensively so the UI also works with engines that don't carry balances.
 */
export function carriedTo(c: ClosedStatementView): number | null {
  return (c as ClosedStatementView & { carriedTo?: number | null }).carriedTo ?? null;
}

/** Closed statements that still have money to pay against them (not carried into a later one). */
export function awaitingPayment(st: ConsignorStatements): ClosedStatementView[] {
  return st.closed.filter((c) => c.status !== "PAID" && carriedTo(c) === null);
}

export const KIND_WORD: Record<EntryKind, string> = {
  sale: "Sale",
  refund: "Refund",
  refund_reversal: "Refund reversed",
  correction: "Correction",
};

const KIND_PILL: Record<EntryKind, PillKind> = {
  sale: "neutral",
  refund: "refund",
  refund_reversal: "consignor",
  correction: "review",
};

export function EntryKindPill({ kind }: { kind: EntryKind }) {
  return (
    <Pill kind={KIND_PILL[kind]} plain={kind === "sale"}>
      {KIND_WORD[kind]}
    </Pill>
  );
}

/** "70% after fees" — rule as printed on an entry (full wording is on the statement's rule list). */
export function entryRule(e: SettlementEntry): string {
  if (e.consignorBps === null || !e.base) return "";
  return `${bpsToPercentString(e.consignorBps)} ${BASE_SHORT[e.base]}`;
}

function CorrectionLink({ e, numberOf, onOpen }: { e: SettlementEntry; numberOf: (id: string) => number | null; onOpen?: (n: number) => void }) {
  if (e.kind !== "correction" || !e.correctsSettlementId) return null;
  const n = numberOf(e.correctsSettlementId);
  if (n === null || !onOpen) return null;
  return (
    <button type="button" onClick={() => onOpen(n)} className="touch-target mt-1 inline-flex h-7 items-center text-sm type-label text-ink underline underline-offset-4">
      Open statement #{n}
    </button>
  );
}

/**
 * Entries of a statement (draft or closed snapshot). Desktop: a real table; below md: stacked rows.
 * Corrections show their note and a link to the statement they correct.
 */
export function EntriesTable({
  entries,
  numberOf = () => null,
  onOpenStatement,
  caption,
}: {
  entries: SettlementEntry[];
  numberOf?: (settlementId: string) => number | null;
  onOpenStatement?: (n: number) => void;
  caption: string;
}) {
  if (!entries.length) return null;
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-table">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-sunken text-left text-sm text-ink-2">
            <tr>
              <th scope="col" className="px-3 py-2.5 type-label">Date</th>
              <th scope="col" className="px-3 py-2.5 type-label">Order ID</th>
              <th scope="col" className="px-3 py-2.5 type-label">Item</th>
              <th scope="col" className="px-3 py-2.5 type-label">Type</th>
              <th scope="col" className="px-3 py-2.5 type-label">Rule</th>
              <th scope="col" className="px-3 py-2.5 text-right type-label">Split base</th>
              <th scope="col" className="px-3 py-2.5 text-right type-label">Amount</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e, i) => (
              <tr
                key={`${e.kind}-${e.lineId ?? e.correctsSettlementId ?? ""}-${e.transactionId ?? i}`}
                data-testid="entry-row"
                data-kind={e.kind}
                className={cn(
                  "print-avoid-break border-t border-line align-top",
                  e.kind === "refund" && "shadow-[inset_3px_0_0_var(--color-negative)]",
                  e.kind === "correction" && "shadow-[inset_3px_0_0_var(--color-warning)]",
                )}
              >
                <td className="whitespace-nowrap px-3 py-2.5 tnum">{e.date ? formatDate(e.date, { year: false }) : <span className="text-ink-3">Posted now</span>}</td>
                <td className="whitespace-nowrap px-3 py-2.5 order-id">{e.orderId ?? <span className="text-ink-3">—</span>}</td>
                <td className="max-w-[24rem] px-3 py-2.5">
                  <span className="line-clamp-2">{e.title}</span>
                  {e.kind !== "sale" && e.note ? <span className="mt-0.5 block text-sm text-ink-2">{e.note}</span> : null}
                  <CorrectionLink e={e} numberOf={numberOf} onOpen={onOpenStatement} />
                </td>
                <td className="px-3 py-2.5">
                  <EntryKindPill kind={e.kind} />
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-ink-2">{entryRule(e) || <span className="text-ink-3">—</span>}</td>
                <td className="px-3 py-2.5 text-right">{e.splitBase === null ? <span className="text-ink-3">—</span> : <MoneyValue cents={e.splitBase} />}</td>
                <td className="px-3 py-2.5 text-right">
                  <MoneyValue cents={e.amount} tone="consignor" data-testid="entry-amount" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-col divide-y divide-line md:hidden">
        {entries.map((e, i) => (
          <li
            key={`${e.kind}-${e.lineId ?? e.correctsSettlementId ?? ""}-${e.transactionId ?? i}`}
            data-testid="entry-row"
            data-kind={e.kind}
            className={cn("py-3 first:pt-0", (e.kind === "refund" || e.kind === "correction") && "border-l-[3px] pl-3", e.kind === "refund" && "border-l-negative", e.kind === "correction" && "border-l-warning")}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="line-clamp-2 text-base">{e.title}</span>
              <MoneyValue cents={e.amount} tone="consignor" className="type-dense text-base" data-testid="entry-amount" />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-ink-3">
              <span className="tnum">{e.date ? formatDate(e.date, { year: false }) : "Posted now"}</span>
              {e.orderId ? <span className="order-id">{e.orderId}</span> : null}
              <EntryKindPill kind={e.kind} />
            </div>
            {e.kind !== "sale" && e.note ? <p className="mt-1 text-sm text-ink-2">{e.note}</p> : null}
            <CorrectionLink e={e} numberOf={numberOf} onOpen={onOpenStatement} />
            {e.splitBase !== null ? (
              <details className="mt-1">
                <summary className="touch-target flex h-8 cursor-pointer items-center text-sm type-label text-ink">Details</summary>
                <dl className="mt-1 grid grid-cols-2 gap-y-1 text-table">
                  <dt className="text-ink-2">Rule</dt>
                  <dd className="text-right">{entryRule(e)}</dd>
                  <dt className="text-ink-2">Split base</dt>
                  <dd className="text-right">
                    <MoneyValue cents={e.splitBase} />
                  </dd>
                </dl>
              </details>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}

/** One row of a "how the balance adds up" list: label left, engine amount right. */
export function SumRow({
  label,
  cents,
  deduction = false,
  total = false,
  testId,
}: {
  label: string;
  cents: number;
  deduction?: boolean;
  total?: boolean;
  testId?: string;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4 py-1.5", total && "mt-1 border-t-2 border-ink pt-2.5")}>
      <dt className={cn(total ? "type-label text-ink" : "text-ink-2")}>{label}</dt>
      <dd>
        <MoneyValue
          cents={cents}
          deduction={deduction}
          tone={deduction ? "ink" : "consignor"}
          size={total ? "lg" : "base"}
          className={total ? "type-figure-lg" : undefined}
          data-testid={testId}
        />
      </dd>
    </div>
  );
}

/**
 * Plain-text summary for pasting into a message (no email is sent by the app).
 * Amounts are engine values, formatted only.
 */
export function statementText(v: StatementView, extra: { paid?: number; remaining?: number } = {}): string {
  const lines: string[] = [];
  lines.push(`Statement #${v.number} for ${v.consignorName}`);
  lines.push(`Period: ${formatRange(v.periodStart, v.periodEnd)}${v.closedAt ? ` (closed ${formatDate(v.closedAt.slice(0, 10))})` : " (draft, not closed)"}`);
  if (v.notFinal.length) lines.push(`NOT FINAL: ${plural(v.notFinal.length, "item")} still need attention.`);
  lines.push("");
  lines.push(`Opening balance: ${displayMoney(v.openingBalance)}`);
  for (const e of v.entries) {
    const when = e.date ? formatDate(e.date, { year: false }) : "Posted now";
    lines.push(`${when}  ${e.orderId ?? ""}  ${KIND_WORD[e.kind]}: ${e.title}  ${displayMoney(e.amount)}`.replace(/\s{3,}/g, "  "));
  }
  for (const p of v.payouts) lines.push(`Payment ${formatDate(p.date, { year: false })}${p.note ? ` (${p.note})` : ""}: ${displayMoney(-p.amount)}`);
  lines.push(`Closing balance: ${displayMoney(v.closingBalance)}${v.closingBalance < 0 ? " (overpaid, comes off the next payout)" : ""}`);
  if (extra.paid !== undefined) lines.push(`Paid against this statement: ${displayMoney(extra.paid)}`);
  if (extra.remaining !== undefined) lines.push(`Still to pay: ${displayMoney(extra.remaining)}`);
  lines.push("");
  lines.push("Every line is tied to a Whatnot Order ID. Closed statements don't change; later changes appear as corrections on the next one.");
  return lines.join("\n");
}

/**
 * Where a consignor's weekly loop stands, for lists: draft status (+ NOT FINAL) and closed
 * statements still awaiting payment. Engine values only.
 */
export function LoopSummary({ st, showNotFinal = true }: { st: ConsignorStatements; showNotFinal?: boolean }) {
  const d = st.draft;
  const unpaid = awaitingPayment(st);
  const hasDraft = d.entries.length > 0 || d.payouts.length > 0;
  const missingCost = new Set(d.blockers.filter((b) => b.code === "missing_cost").map((b) => b.lineId)).size;
  return (
    <span className="flex flex-wrap items-center gap-2" data-testid="loop-summary">
      {hasDraft ? (
        <span className="inline-flex items-center gap-1.5 text-sm text-ink-2">
          Statement #{d.number}
          <StatusPill status={d.status} testId="list-draft-status" label={draftStatusLabel(d)} />
        </span>
      ) : (
        <span className="text-sm text-ink-3" data-testid="list-nothing">
          {d.number > 1 ? `Nothing to close since statement #${d.number - 1}` : "Nothing to close: no sales yet"}
        </span>
      )}
      {showNotFinal && d.status === "NEEDS_REVIEW" ? (
        <Pill kind="incomplete" data-testid="list-not-final">
          {missingCost ? `Not final: ${missingCost} need cost` : "Not final"}
        </Pill>
      ) : null}
      {unpaid.map((c) => (
        <Pill key={c.id} kind="consignor" data-testid="list-awaiting">
          #{c.number} awaiting payment: {displayMoney(c.remaining)}
        </Pill>
      ))}
    </span>
  );
}
