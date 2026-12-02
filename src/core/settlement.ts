import { PRODUCT_NAME } from "./types";
/**
 * Settlement lifecycle (docs/SETTLEMENT_RULES.md).
 *
 * A consignor's balance is a list of dated ENTRIES:
 *   sale            share of a sale (rule version of the sale), dated by its transaction-completed date
 *   refund          change in share caused by a refund row, dated by the refund row (same rule as the sale)
 *   refund_reversal change caused by a reversed / appealed refund (positive), dated by its row
 *   correction      difference between a CLOSED statement's snapshot and what its period recomputes to now,
 *                   posted in the next statement and linked to the closed one
 * minus PAYOUTS. A statement covers a period; closing it freezes an immutable snapshot that is never
 * recomputed. Payments are recorded against closed statements. No money is moved.
 */
import { consignorShareAt, ruleVersionFor } from "./engine";
import type { Cents } from "./money";
import {
  type ClosedSettlement,
  type Consignor,
  type Ledger,
  type LineResult,
  type Payout,
  type RuleVersion,
  type SettlementEntry,
  type SettlementStatus,
  type SplitRule,
  type Workspace,
} from "./types";

export type BlockerCode = "missing_cost" | "estimated_fees" | "undated" | "unknown_status" | "no_rule_in_force" | "refund_allocation";

export interface StatementBlocker {
  code: BlockerCode;
  lineId: string;
  orderId: string;
  title: string;
  message: string;
  /** only estimated fees can be accepted explicitly at close; everything else must be fixed */
  acknowledgeable: boolean;
}

export interface DraftStatement {
  consignorId: string;
  /** number this statement will get when closed */
  number: number;
  periodStart: string | null;
  periodEnd: string | null;
  openingBalance: Cents;
  entries: SettlementEntry[];
  periodAmount: Cents;
  /** payments recorded since the last close (not yet in any closed statement) */
  payouts: Payout[];
  closingBalance: Cents;
  status: Extract<SettlementStatus, "DRAFT" | "NEEDS_REVIEW">;
  blockers: StatementBlocker[];
  /** entries dated after periodEnd that stay for the next statement */
  laterEntries: number;
  /** suggested period ends: Sundays (Whatnot weekly report weeks are Monday–Sunday UTC) + last entry date */
  suggestedEnds: string[];
}

export interface ClosedStatementView extends ClosedSettlement {
  status: Extract<SettlementStatus, "CLOSED" | "PARTIALLY_PAID" | "PAID">;
  /** payments recorded against this statement */
  paid: Cents;
  /** amount still due on this statement (closingBalance − paid, never < 0) */
  remaining: Cents;
  /** recomputed now − snapshot − corrections already closed; becomes a correction in the draft when ≠ 0 */
  pendingCorrection: Cents;
  /** when a later statement is closed, an unpaid balance is carried into it (pay against that one) */
  carriedTo: number | null;
}

export interface ConsignorStatements {
  consignor: Consignor;
  closed: ClosedStatementView[];
  draft: DraftStatement;
}

export class StatementBlockedError extends Error {
  constructor(public blockers: StatementBlocker[]) {
    super(`This statement can't be closed yet: ${blockers.length} item${blockers.length === 1 ? "" : "s"} need attention.`);
  }
}

/* ---------------- entries ---------------- */

function ruleOf(v: RuleVersion): SplitRule {
  return { consignorBps: v.consignorBps, base: v.base };
}

/** All current (recomputed) entries for a consignor, before any period logic. */
export function consignorEntries(ledger: Ledger, consignor: Consignor): SettlementEntry[] {
  const out: SettlementEntry[] = [];
  const refundsByLine = new Map<string, typeof ledger.adjustments>();
  for (const a of ledger.adjustments) {
    if (a.adjustment.kind !== "refund" || !a.matchedLineId) continue;
    const arr = refundsByLine.get(a.matchedLineId) ?? [];
    arr.push(a);
    refundsByLine.set(a.matchedLineId, arr);
  }
  for (const r of ledger.lines) {
    if (r.owner !== consignor.id || r.excluded) continue;
    const version = ruleVersionFor(consignor, r.line);
    const rule = ruleOf(version);
    const inputs = {
      gross: r.gross,
      rowRefund: r.refund - r.refundFromAdjustments,
      feesTotal: r.fees.total,
      shippingCost: r.shippingCost,
      cost: r.cost,
    };
    const base0 = consignorShareAt(inputs, rule, 0);
    const common = {
      lineId: r.line.id,
      orderId: r.line.orderId,
      title: r.line.title,
      ruleVersionId: version.id,
      consignorBps: version.consignorBps,
      base: version.base,
      correctsSettlementId: null,
    };
    out.push({
      ...common,
      kind: "sale",
      date: r.line.date ?? r.line.placedDate ?? null,
      transactionId: r.line.transactionId ?? null,
      splitBase: base0.base,
      amount: base0.share,
      note: "",
      breakdown: { gross: r.gross, refund: inputs.rowRefund, fees: r.fees.total, shipping: r.shippingCost, cost: r.cost },
    });
    const refunds = [...(refundsByLine.get(r.line.id) ?? [])].sort(
      (a, b) => (a.adjustment.date ?? "").localeCompare(b.adjustment.date ?? "") || a.adjustment.sourceRow - b.adjustment.sourceRow,
    );
    let cumulative = 0;
    let prevShare = base0.share;
    for (const a of refunds) {
      cumulative += -a.adjustment.amount;
      const now = consignorShareAt(inputs, rule, cumulative);
      const delta = now.share - prevShare;
      prevShare = now.share;
      out.push({
        ...common,
        kind: a.adjustment.amount < 0 ? "refund" : "refund_reversal",
        // Audit V2-m3: an undated refund stays undated (open statement), never back-dated into a closed one.
        date: a.adjustment.date ?? null,
        adjustmentId: a.adjustment.id,
        transactionId: a.adjustment.transactionId ?? null,
        splitBase: now.base,
        amount: delta,
        note:
          a.adjustment.amount < 0
            ? `Refund on order ${r.line.orderId} (${a.adjustment.rawType ?? "refund"}), using the rule of the original sale.`
            : `Refund reversed on order ${r.line.orderId} (${a.adjustment.rawType ?? "reversal"}).`,
      });
    }
  }
  return out;
}

/* ---------------- periods ---------------- */

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Sunday on or after the given day (Whatnot weekly report weeks run Monday–Sunday UTC). */
export function weekEnd(day: string): string {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(day, (7 - dow) % 7);
}

function closedFor(ws: Workspace, consignorId: string): ClosedSettlement[] {
  return (ws.settlements ?? []).filter((s) => s.consignorId === consignorId).sort((a, b) => a.number - b.number);
}

/** Last closed period end for a consignor, or null. Rule changes must start after it. */
export function lastClosedEnd(ws: Workspace, consignorId: string): string | null {
  const c = closedFor(ws, consignorId);
  return c.length ? c[c.length - 1]!.periodEnd : null;
}

/** Closed statement whose coverage contains the date (statement #1 covers everything up to its end). */
function coveringIndex(closed: ClosedSettlement[], day: string): number {
  for (let i = 0; i < closed.length; i++) if (day <= closed[i]!.periodEnd) return i;
  return -1;
}

/** Stable identity of an entry across recomputations (kind + sale line + source refund row). */
export function entryKey(e: Pick<SettlementEntry, "kind" | "lineId" | "adjustmentId">): string {
  return `${e.kind}|${e.lineId ?? ""}|${e.adjustmentId ?? ""}`;
}

function sum(entries: readonly SettlementEntry[]): Cents {
  return entries.reduce((a, e) => a + e.amount, 0);
}

function blockersFor(ledger: Ledger, consignor: Consignor, lineIds: Set<string>): StatementBlocker[] {
  const out: StatementBlocker[] = [];
  const byId = new Map<string, LineResult>(ledger.lines.map((r) => [r.line.id, r]));
  const itemsPerOrder = new Map<string, number>();
  for (const r of ledger.lines) if (!r.excluded) itemsPerOrder.set(r.line.orderId, (itemsPerOrder.get(r.line.orderId) ?? 0) + 1);
  const multiItemRefundOrders = new Set<string>();
  for (const a of ledger.adjustments) {
    if (a.adjustment.kind === "refund" && a.adjustment.orderId && (itemsPerOrder.get(a.adjustment.orderId) ?? 0) > 1) {
      multiItemRefundOrders.add(a.adjustment.orderId);
    }
  }
  for (const id of lineIds) {
    const r = byId.get(id);
    if (!r) continue;
    const v = ruleVersionFor(consignor, r.line);
    const base = { lineId: id, orderId: r.line.orderId, title: r.line.title };
    if (v.base === "after_fees_and_costs" && r.cost === null) {
      out.push({
        ...base,
        code: "missing_cost",
        acknowledgeable: false,
        message: `"${r.line.title}" has no cost yet (unknown is not $0). Enter its cost — or set it to $0 if it really cost nothing.`,
      });
    }
    if (r.feeSource === "estimated" && v.base !== "gross") {
      out.push({
        ...base,
        code: "estimated_fees",
        acknowledgeable: true,
        message: `Fees for "${r.line.title}" are estimated (not in the file) and this split depends on fees.`,
      });
    }
    if (!r.line.date && !r.line.placedDate) {
      out.push({ ...base, code: "undated", acknowledgeable: false, message: `"${r.line.title}" has no date, so it can't be placed in a statement period.` });
    }
    if (r.line.status === "unknown") {
      out.push({ ...base, code: "unknown_status", acknowledgeable: false, message: `"${r.line.title}" has a status we don't recognise (${r.line.rawStatus ?? "blank"}). Check it before paying.` });
    }
    // Audit V2-m2: a sale ordered before the first rule version has no agreement in force.
    const day = r.line.placedDate ?? r.line.date;
    const first = [...consignor.rules].map((x) => x.effectiveFrom).sort()[0];
    if (day && first && day < first) {
      out.push({
        ...base,
        code: "no_rule_in_force",
        acknowledgeable: false,
        message: `"${r.line.title}" was ordered on ${day}, before ${consignor.name}'s first split rule starts (${first}). Add a rule that covers it or assign the item to yourself.`,
      });
    }
    // Audit V2-m7: refunds attach to the first item of an order; with several items that may be the wrong one.
    if (multiItemRefundOrders.has(r.line.orderId)) {
      out.push({
        ...base,
        code: "refund_allocation",
        acknowledgeable: true,
        message: `Order ${r.line.orderId} has several items and a refund; ${PRODUCT_NAME} applies the refund to the first item. Confirm that's right for "${r.line.title}".`,
      });
    }
  }
  return out;
}

/**
 * Statements of one consignor: immutable closed ones (with payment status) and the current draft
 * covering everything after the last close up to `periodEnd` (default: latest entry).
 */
export function statementsFor(ws: Workspace, ledger: Ledger, consignorId: string, periodEnd?: string | null): ConsignorStatements {
  const consignor = ws.consignors.find((c) => c.id === consignorId);
  if (!consignor) throw new Error("Unknown consignor.");
  const closed = closedFor(ws, consignorId);
  const entries = consignorEntries(ledger, consignor);

  // Corrections: what each closed period recomputes to now vs. its snapshot (+ corrections already closed).
  const correctionsClosed = new Map<string, Cents>();
  for (const s of closed) for (const e of s.entries) if (e.kind === "correction" && e.correctsSettlementId) {
    correctionsClosed.set(e.correctsSettlementId, (correctionsClosed.get(e.correctsSettlementId) ?? 0) + e.amount);
  }
  const currentByClosed = closed.map(() => [] as SettlementEntry[]);
  const open: SettlementEntry[] = [];
  // Re-audit V2 MJ-1: an UNDATED entry belongs to the closed statement that already contains it (matched by
  // kind + sale line + source row), so it isn't posted again on every later statement.
  const undatedHome = new Map<string, number>();
  closed.forEach((s, i) => {
    for (const e of s.entries) if (!e.date && e.kind !== "correction") undatedHome.set(entryKey(e), i);
  });
  for (const e of entries) {
    const i = e.date ? coveringIndex(closed, e.date) : (undatedHome.get(entryKey(e)) ?? -1);
    if (i >= 0) currentByClosed[i]!.push(e);
    else open.push(e);
  }
  const corrections: SettlementEntry[] = [];
  const pending = new Map<string, Cents>();
  closed.forEach((s, i) => {
    const snapshotOwn = sum(s.entries.filter((e) => e.kind !== "correction"));
    const diff = sum(currentByClosed[i]!) - snapshotOwn - (correctionsClosed.get(s.id) ?? 0);
    pending.set(s.id, diff);
    if (diff !== 0) {
      // Explain which orders changed (compare per line).
      const before = new Map<string, Cents>();
      for (const e of s.entries) if (e.lineId && e.kind !== "correction") before.set(e.lineId, (before.get(e.lineId) ?? 0) + e.amount);
      const after = new Map<string, { amount: Cents; orderId: string | null }>();
      for (const e of currentByClosed[i]!) if (e.lineId) {
        const x = after.get(e.lineId) ?? { amount: 0, orderId: e.orderId };
        x.amount += e.amount;
        after.set(e.lineId, x);
      }
      const changed = new Set<string>();
      for (const [id, x] of after) if ((before.get(id) ?? 0) !== x.amount) changed.add(x.orderId ?? id);
      for (const [id] of before) if (!after.has(id)) changed.add(s.entries.find((e) => e.lineId === id)?.orderId ?? id);
      const list = [...changed].slice(0, 4).join(", ");
      corrections.push({
        kind: "correction",
        date: null,
        lineId: null,
        orderId: null,
        transactionId: null,
        title: `Correction to statement #${s.number} (${s.periodStart} – ${s.periodEnd})`,
        ruleVersionId: null,
        consignorBps: null,
        base: null,
        splitBase: null,
        amount: diff,
        correctsSettlementId: s.id,
        note: `Statement #${s.number} was closed and isn't changed. Data for its period changed afterwards${list ? ` (orders ${list}${changed.size > 4 ? "…" : ""})` : ""}, so the difference is posted here.`,
      });
    }
  });

  const last = closed[closed.length - 1];
  const dated = open.filter((e) => e.date).map((e) => e.date!).sort();
  const periodStart = last ? addDays(last.periodEnd, 1) : (dated[0] ?? null);
  // Re-audit V2 MJ-1: a draft with only undated entries / corrections / payments still needs an end date.
  const today = new Date().toISOString().slice(0, 10);
  const latest = dated[dated.length - 1] ?? (periodStart && periodStart > today ? periodStart : today);
  const end = periodEnd && latest && periodEnd < latest ? periodEnd : latest;
  const inPeriod = open.filter((e) => !e.date || !end || e.date <= end);
  const laterEntries = open.length - inPeriod.length;
  const draftEntries = [...corrections, ...inPeriod].sort(
    (a, b) => (a.date ?? "").localeCompare(b.date ?? "") || (a.orderId ?? "").localeCompare(b.orderId ?? ""),
  );

  const inClosed = new Set<string>();
  for (const s of closed) for (const p of s.payouts) inClosed.add(p.id);
  const payouts = ws.payouts.filter((p) => p.consignorId === consignorId && !inClosed.has(p.id)).sort((a, b) => a.date.localeCompare(b.date));

  const lineIds = new Set<string>();
  for (const e of inPeriod) if (e.lineId) lineIds.add(e.lineId);
  for (let i = 0; i < closed.length; i++) if ((pending.get(closed[i]!.id) ?? 0) !== 0) for (const e of currentByClosed[i]!) if (e.lineId) lineIds.add(e.lineId);
  const blockers = blockersFor(ledger, consignor, lineIds);

  const openingBalance = last?.closingBalance ?? 0;
  const periodAmount = sum(draftEntries);
  const paidNow = payouts.reduce((a, p) => a + p.amount, 0);
  const suggested = new Set<string>();
  // Re-audit V2C N1: suggestions come only from sales/refund entries — payments alone never make a
  // statement closable, and a period never ends after the data it contains.
  if (open.length && periodStart && latest) {
    for (let d = weekEnd(periodStart); d < latest; d = addDays(d, 7)) suggested.add(d);
    suggested.add(latest);
    // Re-audit V2C: also offer the Sunday that ends the latest data's week once that week is over, so a
    // consignor whose sales stop mid-week can still be closed with everyone else in the weekly batch.
    const sunday = weekEnd(latest);
    if (sunday !== latest && sunday < today) suggested.add(sunday);
  }

  const paidAgainst = (id: string) => ws.payouts.filter((p) => p.settlementId === id).reduce((a, p) => a + p.amount, 0);
  // Audit V2-M1: a closing balance is cumulative (it includes what earlier statements left unpaid).
  // Once a later statement is closed, an earlier statement's unpaid part is CARRIED into it, so only the
  // latest closed statement can show an amount still to pay — otherwise the same money is "due" twice.
  const closedViews: ClosedStatementView[] = closed.map((s, i) => {
    const paid = paidAgainst(s.id);
    const due = s.closingBalance;
    const carriedTo = i < closed.length - 1 ? closed[i + 1]!.number : null;
    const status: ClosedStatementView["status"] = due <= 0 || paid >= due ? "PAID" : paid > 0 ? "PARTIALLY_PAID" : "CLOSED";
    const remaining = carriedTo !== null ? 0 : Math.max(0, due - paid);
    return { ...s, status, paid, remaining, carriedTo: status === "PAID" ? null : carriedTo, pendingCorrection: pending.get(s.id) ?? 0 };
  });
  // Re-audit V2C n3: a balance carried forward is settled when the statement it was carried into is PAID.
  for (let i = closedViews.length - 2; i >= 0; i--) {
    const v = closedViews[i]!;
    const next = closedViews[i + 1]!;
    if (v.carriedTo !== null && next.status === "PAID") closedViews[i] = { ...v, status: "PAID" };
  }

  return {
    consignor,
    closed: closedViews,
    draft: {
      consignorId,
      number: closed.length + 1,
      periodStart,
      periodEnd: end,
      openingBalance,
      entries: draftEntries,
      periodAmount,
      payouts,
      closingBalance: openingBalance + periodAmount - paidNow,
      status: blockers.length ? "NEEDS_REVIEW" : "DRAFT",
      blockers,
      laterEntries,
      suggestedEnds: [...suggested],
    },
  };
}

/**
 * Close the draft statement through `periodEnd`. Refuses while blockers exist (estimated fees may be
 * accepted explicitly via `acknowledgeEstimatedFees`, which is recorded on the statement).
 */
export function closeStatement(
  ws: Workspace,
  ledger: Ledger,
  consignorId: string,
  periodEnd: string,
  opts: { now?: string; acknowledgeEstimatedFees?: boolean; acknowledgeWarnings?: boolean; id?: string } = {},
): Workspace {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(periodEnd) || Number.isNaN(Date.parse(`${periodEnd}T00:00:00Z`)) || new Date(`${periodEnd}T00:00:00Z`).toISOString().slice(0, 10) !== periodEnd) {
    throw new Error("Period end must be a real date (YYYY-MM-DD).");
  }
  const { draft, consignor } = statementsFor(ws, ledger, consignorId, periodEnd);
  if (draft.periodStart && periodEnd < draft.periodStart) throw new Error(`The statement can't end before it starts (${draft.periodStart}).`);
  // Audit V2-m1: never close into the future (it would lock rules and turn new sales into lump corrections).
  if (!draft.entries.length) {
    throw new Error("There is nothing to close in this period: no sales, refunds or corrections. Payments recorded since the last close carry to the next statement.");
  }
  // Re-audit V2C N1: never close past the latest dated entry of the period (undated-only → today).
  const today = (opts.now ?? new Date().toISOString()).slice(0, 10);
  const lastEntry = draft.entries.map((e) => e.date).filter((d): d is string => !!d).sort().at(-1);
  // The week (Mon–Sun, Whatnot's report week) containing the latest entry may be closed; empty later weeks may not.
  const limit = lastEntry ? weekEnd(lastEntry) : today;
  if (periodEnd > limit) throw new Error(`A statement can't be closed past ${limit} (the end of the week of its latest sale or refund).`);
  const hard = draft.blockers.filter((b) => !b.acknowledgeable);
  const soft = draft.blockers.filter((b) => b.acknowledgeable);
  const acknowledged = opts.acknowledgeEstimatedFees || opts.acknowledgeWarnings;
  if (hard.length || (soft.length && !acknowledged)) throw new StatementBlockedError(hard.length ? hard : soft);
  const used = new Set(draft.entries.map((e) => e.ruleVersionId).filter((x): x is string => !!x));
  const snapshot: ClosedSettlement = {
    id: opts.id ?? `stm_${consignorId.slice(-6)}_${draft.number}_${Date.now().toString(36)}`,
    consignorId,
    number: draft.number,
    periodStart: draft.periodStart ?? periodEnd,
    periodEnd,
    closedAt: opts.now ?? new Date().toISOString(),
    openingBalance: draft.openingBalance,
    entries: draft.entries.map((e) => ({ ...e })),
    periodAmount: draft.periodAmount,
    payouts: draft.payouts.map((p) => ({ id: p.id, amount: p.amount, date: p.date })),
    closingBalance: draft.closingBalance,
    ruleVersions: consignor.rules.filter((v) => used.has(v.id)).map((v) => ({ ...v })),
    acknowledgements: [...new Set(soft.map((b) => b.code))].map((code) => {
      const nItems = soft.filter((b) => b.code === code).length;
      const what = code === "estimated_fees" ? "Estimated fees accepted" : "Refund applied to the first item of a multi-item order accepted";
      return `${what} for ${nItems} item${nItems === 1 ? "" : "s"} at close.`;
    }),
  };
  return { ...ws, settlements: [...(ws.settlements ?? []), snapshot] };
}

/* ---------------- one shape for exports and UI ---------------- */

export interface StatementView {
  consignorName: string;
  number: number;
  status: SettlementStatus;
  periodStart: string | null;
  periodEnd: string | null;
  closedAt: string | null;
  openingBalance: Cents;
  entries: SettlementEntry[];
  periodAmount: Cents;
  payouts: { id: string; amount: Cents; date: string; note: string }[];
  closingBalance: Cents;
  /** payments recorded against a closed statement after it was closed */
  paidAfterClose: Cents;
  /** closed statements: amount still to pay (0 when carried into a later statement) */
  remaining: Cents;
  /** closed statements: later statement this unpaid balance was carried into */
  carriedTo: number | null;
  ruleVersions: RuleVersion[];
  acknowledgements: string[];
  /** reasons the amounts are not final (draft blockers); empty for closed statements */
  notFinal: string[];
}

export function draftView(st: ConsignorStatements): StatementView {
  const d = st.draft;
  const used = new Set(d.entries.map((e) => e.ruleVersionId));
  return {
    consignorName: st.consignor.name,
    number: d.number,
    status: d.status,
    periodStart: d.periodStart,
    periodEnd: d.periodEnd,
    closedAt: null,
    openingBalance: d.openingBalance,
    entries: d.entries,
    periodAmount: d.periodAmount,
    payouts: d.payouts.map((p) => {
      const forN = st.closed.find((c) => c.id === p.settlementId)?.number;
      return { id: p.id, amount: p.amount, date: p.date, note: [p.note, forN ? `for statement #${forN}` : ""].filter(Boolean).join(", ") };
    }),
    closingBalance: d.closingBalance,
    paidAfterClose: 0,
    remaining: 0,
    carriedTo: null,
    ruleVersions: st.consignor.rules.filter((v) => used.has(v.id)),
    acknowledgements: [],
    notFinal: d.blockers.map((b) => b.message),
  };
}

export function closedView(st: ConsignorStatements, number: number): StatementView {
  const c = st.closed.find((s) => s.number === number);
  if (!c) throw new Error("Unknown statement.");
  return {
    consignorName: st.consignor.name,
    number: c.number,
    status: c.status,
    periodStart: c.periodStart,
    periodEnd: c.periodEnd,
    closedAt: c.closedAt,
    openingBalance: c.openingBalance,
    entries: c.entries,
    periodAmount: c.periodAmount,
    payouts: c.payouts.map((p) => ({ ...p, note: "" })),
    closingBalance: c.closingBalance,
    paidAfterClose: c.paid,
    remaining: c.remaining,
    carriedTo: c.carriedTo,
    ruleVersions: c.ruleVersions,
    acknowledgements: c.acknowledgements,
    notFinal: [],
  };
}
