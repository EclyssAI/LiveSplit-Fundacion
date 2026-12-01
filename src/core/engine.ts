import { applyBps, BPS_100, type Cents } from "./money";
import {
  SELF_OWNER,
  type Adjustment,
  type Consignor,
  type ConsignorResult,
  type RuleVersion,
  type FeeBreakdown,
  type FeeModel,
  type FeeSource,
  type Issue,
  type Ledger,
  type LineResult,
  type OwnerId,
  type Reconciliation,
  type SaleLine,
  type ShowResult,
  type SplitRule,
  type Totals,
  type Workspace,
} from "./types";

export const NO_SHOW_LABEL = "Unassigned show";

const ZERO_FEES: FeeBreakdown = { commission: 0, processing: 0, feeTax: 0, other: 0, total: 0 };

/** Owner resolution order: manual override > consignor tag in title/SKU > self. */
export function resolveOwner(
  line: SaleLine,
  consignors: readonly Consignor[],
  overrides: Readonly<Record<string, OwnerId>>,
): { owner: OwnerId; source: LineResult["ownerSource"] } {
  const o = overrides[line.id];
  if (o && (o === SELF_OWNER || consignors.some((c) => c.id === o))) return { owner: o, source: "override" };
  for (const c of consignors) {
    const tag = c.tag.trim().toUpperCase();
    if (!tag) continue;
    if (line.title.toUpperCase().includes(`[${tag}]`)) return { owner: c.id, source: "tag" };
    if (line.sku && line.sku.toUpperCase().startsWith(`${tag}-`)) return { owner: c.id, source: "tag" };
  }
  return { owner: SELF_OWNER, source: "default" };
}

/**
 * Fees for one line. Rule: if the file states ANY fee for this line, the file is the only
 * source (no estimate is mixed in, so fees are never double counted). Component columns win
 * over a total column; when both exist they are cross-checked.
 */
export function resolveFees(
  line: SaleLine,
  model: FeeModel,
  estimate: boolean,
  isFirstLineOfOrder: boolean,
): { fees: FeeBreakdown; source: FeeSource; issues: Issue[] } {
  const issues: Issue[] = [];
  const f = line.fileFees;
  const hasComponents = f.commission !== null || f.processing !== null || f.feeTax !== null || f.other !== null;
  if (hasComponents) {
    const fees: FeeBreakdown = {
      commission: f.commission ?? 0,
      processing: f.processing ?? 0,
      feeTax: f.feeTax ?? 0,
      other: f.other ?? 0,
      total: 0,
    };
    fees.total = fees.commission + fees.processing + fees.feeTax + fees.other;
    if (line.itemPrice > 0 && (f.commission === null || f.processing === null)) {
      issues.push({
        code: "fees_partial",
        severity: "warning",
        row: line.sourceRow,
        lineId: line.id,
        message: `Order ${line.orderId}: the file has no ${f.commission === null ? "commission" : "payment processing"} fee for this sale, so it's counted as $0. Map that column if your file has it.`,
      });
    }
    if (f.total !== null && Math.abs(f.total - fees.total) > 1) {
      issues.push({
        code: "fee_total_mismatch",
        severity: "warning",
        row: line.sourceRow,
        lineId: line.id,
        message: `Order ${line.orderId}: fee columns add up to ${(fees.total / 100).toFixed(2)} but the file's total fee is ${(f.total / 100).toFixed(2)}. Using the individual columns.`,
      });
    }
    return { fees, source: "file", issues };
  }
  if (f.total !== null) {
    return { fees: { ...ZERO_FEES, other: f.total, total: f.total }, source: "file", issues };
  }
  // Giveaways ($0 items) carry no commission or processing fee on Whatnot.
  if (line.itemPrice === 0) return { fees: { ...ZERO_FEES }, source: "file", issues };
  if (!estimate) {
    issues.push({
      code: "fees_missing",
      severity: "warning",
      row: line.sourceRow,
      lineId: line.id,
      message: `Order ${line.orderId}: no fee columns in the file and fee estimates are off. Fees counted as $0.`,
    });
    return { fees: { ...ZERO_FEES }, source: "none", issues };
  }
  const commission = applyBps(line.itemPrice, model.commissionBps);
  const processing =
    applyBps(line.itemPrice + line.shipping + line.tax, model.processingBps) +
    (isFirstLineOfOrder ? model.processingFixedCents : 0);
  return { fees: { ...ZERO_FEES, commission, processing, total: commission + processing }, source: "estimated", issues };
}

/** Split a base between consignor and seller. Seller receives the rounding remainder so parts always sum to base. */
export function splitAmount(base: Cents, rule: SplitRule): { consignor: Cents; seller: Cents } {
  if (!Number.isInteger(rule.consignorBps) || rule.consignorBps < 0 || rule.consignorBps > BPS_100) {
    throw new RangeError("consignor share must be between 0% and 100%");
  }
  const consignor = applyBps(base, rule.consignorBps);
  return { consignor, seller: base - consignor };
}

/** Rule version that applies to a sale: latest effectiveFrom ≤ order placed date (fallback: completed date). */
export function ruleVersionFor(consignor: Consignor, line: Pick<SaleLine, "placedDate" | "date">): RuleVersion {
  const versions = consignor.rules.length
    ? consignor.rules
    : [legacyVersion(consignor)];
  const sorted = [...versions].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom) || a.createdAt.localeCompare(b.createdAt));
  const day = line.placedDate ?? line.date;
  if (!day) return sorted[sorted.length - 1]!;
  let pick = sorted[0]!;
  for (const v of sorted) if (v.effectiveFrom <= day) pick = v;
  return pick;
}

function legacyVersion(c: Consignor): RuleVersion {
  return {
    id: `rv_legacy_${c.id}`,
    consignorId: c.id,
    consignorBps: c.rule.consignorBps,
    base: c.rule.base,
    costsConsidered: c.rule.base === "after_fees_and_costs",
    effectiveFrom: "2000-01-01",
    createdAt: "2000-01-01T00:00:00.000Z",
    note: "",
    supersedes: null,
  };
}

export interface ShareInputs {
  gross: Cents;
  /** refund stated on the sale row itself */
  rowRefund: Cents;
  feesTotal: Cents;
  shippingCost: Cents;
  /** null = unknown (≠ 0) */
  cost: Cents | null;
}

/**
 * Consignor share of one sale given the cumulative net of refund rows attached so far.
 * Pure; used both for the line total and, step by step, for each refund's delta on statements.
 */
export function consignorShareAt(
  x: ShareInputs,
  rule: SplitRule,
  refundRows: Cents,
): { base: Cents; share: Cents; negativeBase: boolean; fullRefund: boolean } {
  const r = Math.max(0, refundRows);
  const netBefore = x.gross - x.rowRefund - x.feesTotal - x.shippingCost;
  const net = netBefore - r;
  // Refund rows carry the SELLER's debit (a full refund also claws back fees/shipping), not what the
  // buyer got back. A debit that wipes out the sale's net = item fully refunded (audit M2).
  const fullRefund = r > 0 && r >= netBefore;
  const buyerRefund = Math.min(x.gross, x.rowRefund + (fullRefund ? x.gross - x.rowRefund : r));
  const c = x.cost ?? 0;
  let base = rule.base === "gross" ? x.gross - buyerRefund : rule.base === "after_fees" ? net : net - c;
  const negativeBase = base < 0 && !fullRefund;
  if (base < 0) base = 0;
  return { base, share: splitAmount(base, rule).consignor, negativeBase, fullRefund };
}

function emptyTotals(): Totals {
  return {
    lines: 0,
    orders: 0,
    gross: 0,
    refunds: 0,
    fees: { ...ZERO_FEES },
    feesEstimated: 0,
    sellerShipping: 0,
    netAfterFees: 0,
    tips: 0,
    otherAdjustments: 0,
    unmatchedRefunds: 0,
    shippingCollected: 0,
    taxCollected: 0,
    itemCosts: 0,
    expenses: 0,
    consignorShare: 0,
    estimatedProfit: 0,
    profitComplete: true,
    ownLinesMissingCost: 0,
    cancelledLines: 0,
    refundedLines: 0,
  };
}

type WsForLine = Pick<Workspace, "consignors" | "ownerOverrides" | "costs" | "settings">;

export function computeLine(
  line: SaleLine,
  ws: WsForLine,
  isFirstLineOfOrder: boolean,
  refundFromAdjustments: Cents = 0,
): LineResult {
  const { owner, source: ownerSource } = resolveOwner(line, ws.consignors, ws.ownerOverrides);
  const issues: Issue[] = [];
  const consignor = owner === SELF_OWNER ? null : ws.consignors.find((c) => c.id === owner) ?? null;
  const manualCost = Object.prototype.hasOwnProperty.call(ws.costs, line.id) ? ws.costs[line.id]! : null;
  const cost = manualCost ?? line.fileCost;
  const costSource: LineResult["costSource"] = manualCost !== null ? "manual" : line.fileCost !== null ? "file" : null;

  if (line.status === "cancelled") {
    const f = line.fileFees;
    const fileFeeTotal = (f.commission ?? 0) + (f.processing ?? 0) + (f.feeTax ?? 0) + (f.other ?? 0) || (f.total ?? 0);
    if (fileFeeTotal > 0) {
      issues.push({
        code: "cancelled_with_fees",
        severity: "warning",
        row: line.sourceRow,
        lineId: line.id,
        message: `Order ${line.orderId} is cancelled but the file shows fees. Cancelled sales are excluded; check whether those fees were refunded.`,
      });
    }
    return {
      line, owner, ownerSource, excluded: true,
      gross: 0, refund: 0, refundFromAdjustments: 0,
      fees: { ...ZERO_FEES }, feeSource: "none", shippingCost: 0, netAfterFees: 0,
      cost, costSource, splitBase: consignor ? 0 : null,
      consignorShare: 0, ruleVersionId: null, clawback: 0, sellerShare: 0, sellerProfit: 0, issues,
    };
  }

  const gross = line.itemPrice;
  // A full refund with no stated amount refunds the item price.
  const rowRefund = line.status === "refunded" && line.refund === 0 && refundFromAdjustments === 0 ? gross : line.refund;
  const refund = rowRefund + refundFromAdjustments;
  const fee = resolveFees(line, ws.settings.feeModel, ws.settings.estimateMissingFees, isFirstLineOfOrder);
  issues.push(...fee.issues);
  const shippingCost = line.sellerShipping;
  const netBeforeAdjustments = gross - rowRefund - fee.fees.total - shippingCost;
  const netAfterFees = netBeforeAdjustments - refundFromAdjustments;

  // Refund rows (Whatnot ORDER_REFUND) carry the SELLER's cash debit, which for a full refund also
  // claws back fees/shipping — it is not the amount the buyer got back. For a split on the sale price we
  // need the buyer-side refund: a debit that wipes out the sale's net means the item was fully refunded;
  // a smaller debit is a partial refund of that amount (W-22).
  if (refundFromAdjustments === 0 ? refund > gross + line.shipping + line.tax + 1 : refundFromAdjustments > gross + line.shipping + line.tax + fee.fees.total + shippingCost + 1) {
    issues.push({
      code: "refund_exceeds_sale",
      severity: "warning",
      row: line.sourceRow,
      lineId: line.id,
      message: `Order ${line.orderId}: refund is larger than what the buyer paid. Please review.`,
    });
  }

  let splitBase: Cents | null = null;
  let consignorShare = 0;
  let clawback = 0;
  let sellerShare = netAfterFees;
  let sellerProfit: Cents | null;

  let ruleVersionId: string | null = null;
  if (consignor) {
    const c = cost ?? 0;
    const version = ruleVersionFor(consignor, line);
    ruleVersionId = version.id;
    const rule: SplitRule = { consignorBps: version.consignorBps, base: version.base };
    const inputs: ShareInputs = { gross, rowRefund, feesTotal: fee.fees.total, shippingCost, cost };
    if (rule.base === "after_fees_and_costs" && cost === null) {
      issues.push({
        code: "missing_cost",
        severity: "warning",
        row: line.sourceRow,
        lineId: line.id,
        message: `"${line.title}": ${consignor.name}'s split is after costs, but this item has no cost yet (unknown, not $0). Their share is shown as if the cost were $0 and is NOT final — enter the cost, or set it to $0 if it really was free.`,
      });
    }
    if (fee.source === "estimated" && rule.base !== "gross") {
      issues.push({
        code: "estimated_fees_in_split",
        severity: "warning",
        row: line.sourceRow,
        lineId: line.id,
        message: `"${line.title}": ${consignor.name}'s split depends on fees, and the fees for this sale are estimated (not in the file). The share is not final.`,
      });
    }
    const now = consignorShareAt(inputs, rule, refundFromAdjustments);
    splitBase = now.base;
    if (now.negativeBase) {
      issues.push({
        code: "negative_split_base",
        severity: "warning",
        row: line.sourceRow,
        lineId: line.id,
        message: `Order ${line.orderId}: after refunds and fees nothing is left to split for ${consignor.name}. Their share is $0 — check your agreement.`,
      });
    }
    consignorShare = now.share;
    if (refundFromAdjustments > 0) {
      clawback = Math.max(0, consignorShareAt(inputs, rule, 0).share - consignorShare);
    }
    sellerShare = netAfterFees - consignorShare;
    // Unknown cost under an "after costs" rule makes the result uncertain → incomplete.
    sellerProfit = rule.base === "after_fees_and_costs" && cost === null ? null : netAfterFees - consignorShare - c;
  } else {
    sellerProfit = cost === null ? null : netAfterFees - cost;
    if (cost === null && gross > 0) {
      issues.push({
        code: "missing_cost",
        severity: "info",
        row: line.sourceRow,
        lineId: line.id,
        message: `"${line.title}" has no cost yet, so profit for it is incomplete.`,
      });
    }
    // Giveaways and $0 items have no cost of goods to wait for.
    if (cost === null && gross === 0) sellerProfit = netAfterFees;
  }

  return {
    line, owner, ownerSource, excluded: false,
    gross, refund, refundFromAdjustments,
    fees: fee.fees, feeSource: fee.source, shippingCost, netAfterFees,
    cost, costSource, splitBase, consignorShare, ruleVersionId, clawback, sellerShare, sellerProfit, issues,
  };
}

interface AdjustmentTotals {
  tips: Cents;
  other: Cents;
  unmatchedRefunds: Cents;
}

function accumulate(results: readonly LineResult[], expenses: Cents, adj: AdjustmentTotals): Totals {
  const t = emptyTotals();
  const orders = new Set<string>();
  for (const r of results) {
    t.lines++;
    orders.add(r.line.orderId);
    if (r.excluded) {
      t.cancelledLines++;
      continue;
    }
    if (r.refund > 0) t.refundedLines++;
    t.gross += r.gross;
    t.refunds += r.refund;
    t.fees.commission += r.fees.commission;
    t.fees.processing += r.fees.processing;
    t.fees.feeTax += r.fees.feeTax;
    t.fees.other += r.fees.other;
    t.fees.total += r.fees.total;
    if (r.feeSource === "estimated") t.feesEstimated += r.fees.total;
    t.sellerShipping += r.shippingCost;
    t.netAfterFees += r.netAfterFees;
    t.shippingCollected += r.line.shipping;
    t.taxCollected += r.line.tax;
    t.itemCosts += r.cost ?? 0;
    t.consignorShare += r.consignorShare;
    if (r.sellerProfit === null) {
      t.ownLinesMissingCost++;
      t.profitComplete = false;
      t.estimatedProfit += r.netAfterFees - r.consignorShare; // counted without cost; flagged incomplete
    } else t.estimatedProfit += r.sellerProfit;
  }
  t.orders = orders.size;
  t.tips = adj.tips;
  t.otherAdjustments = adj.other;
  t.unmatchedRefunds = adj.unmatchedRefunds;
  t.refunds += adj.unmatchedRefunds;
  t.netAfterFees += adj.tips + adj.other - adj.unmatchedRefunds;
  t.expenses = expenses;
  t.estimatedProfit += adj.tips + adj.other - adj.unmatchedRefunds - expenses;
  return t;
}

const NO_ADJ: AdjustmentTotals = { tips: 0, other: 0, unmatchedRefunds: 0 };

export function computeLedger(ws: Workspace): Ledger {
  // Group lines per order (first line carries the per-order fixed fee and receives refund rows).
  const firstLineOfOrder = new Map<string, string>();
  const linesPerOrder = new Map<string, number>();
  const cancelledOrders = new Set<string>();
  for (const l of ws.lines) {
    if (l.status === "cancelled") {
      cancelledOrders.add(l.orderId);
      continue;
    }
    if (!firstLineOfOrder.has(l.orderId)) firstLineOfOrder.set(l.orderId, l.id);
    linesPerOrder.set(l.orderId, (linesPerOrder.get(l.orderId) ?? 0) + 1);
  }

  // Attach refund rows to their sale by Order ID (refunds often arrive in a later weekly file).
  const refundByLine = new Map<string, Cents>();
  const adjustmentsOut: Ledger["adjustments"] = [];
  const adjIssues: Issue[] = [];
  const adjTotals: AdjustmentTotals = { tips: 0, other: 0, unmatchedRefunds: 0 };
  const showAdj = new Map<string, AdjustmentTotals>();
  const bumpShow = (a: Adjustment, k: keyof AdjustmentTotals, v: Cents) => {
    const key = a.show ?? NO_SHOW_LABEL;
    const s = showAdj.get(key) ?? { ...NO_ADJ };
    s[k] += v;
    showAdj.set(key, s);
  };
  for (const a of ws.adjustments) {
    if (a.kind === "refund") {
      const lineId = a.orderId ? firstLineOfOrder.get(a.orderId) ?? null : null;
      adjustmentsOut.push({ adjustment: a, matchedLineId: lineId });
      if (!lineId && a.orderId && cancelledOrders.has(a.orderId)) {
        adjIssues.push({
          code: "refund_on_cancelled",
          severity: "info",
          row: a.sourceRow,
          message: `Refund on order ${a.orderId} ignored: that sale is cancelled, so it's already excluded from your totals.`,
        });
        continue;
      }
      if (lineId) {
        // Signed: refund rows are negative (add to the refund), reversals/appeals positive (reduce it).
        refundByLine.set(lineId, (refundByLine.get(lineId) ?? 0) - a.amount);
        if ((linesPerOrder.get(a.orderId!) ?? 0) > 1) {
          adjIssues.push({
            code: "refund_split_across_order",
            severity: "info",
            row: a.sourceRow,
            lineId,
            message: `Refund on order ${a.orderId} was applied to the first item of that order. Reassign the item owner if it belongs to another one.`,
          });
        }
      } else if (a.amount > 0) {
        adjTotals.other += a.amount;
        bumpShow(a, "other", a.amount);
        adjIssues.push({
          code: "refund_reversal_unmatched",
          severity: "warning",
          row: a.sourceRow,
          message: `A refund reversal of $${(a.amount / 100).toFixed(2)}${a.orderId ? ` on order ${a.orderId}` : ""} doesn't match a sale you've imported. It's counted as your income, not split with a consignor.`,
        });
      } else {
        adjTotals.unmatchedRefunds += Math.abs(a.amount);
        bumpShow(a, "unmatchedRefunds", Math.abs(a.amount));
        adjIssues.push({
          code: "refund_unmatched",
          severity: "warning",
          row: a.sourceRow,
          message: `Refund of $${(Math.abs(a.amount) / 100).toFixed(2)}${a.orderId ? ` on order ${a.orderId}` : ""} doesn't match a sale you've imported. It's deducted from your totals — import the earlier week to attach it to the item.`,
        });
      }
    } else {
      adjustmentsOut.push({ adjustment: a, matchedLineId: null });
      if (a.kind === "tip") {
        adjTotals.tips += a.amount;
        bumpShow(a, "tips", a.amount);
      } else {
        adjTotals.other += a.amount;
        bumpShow(a, "other", a.amount);
      }
    }
  }

  // A reversal larger than the refunds attached (e.g. refund in a file not imported) can't make a
  // sale worth more than it was: the excess is seller income, never split.
  for (const [lineId, v] of refundByLine) {
    if (v < 0) {
      adjTotals.other += -v;
      refundByLine.set(lineId, 0);
    }
  }
  const lines = ws.lines.map((l) =>
    computeLine(l, ws, firstLineOfOrder.get(l.orderId) === l.id, refundByLine.get(l.id) ?? 0),
  );
  const reconciliation = reconcile(lines, ws, adjTotals);

  const totalExpenses = ws.expenses.reduce((a, e) => a + e.amount, 0);
  const totals = accumulate(lines, totalExpenses, adjTotals);
  const ownTotals = accumulate(lines.filter((r) => r.owner === SELF_OWNER), totalExpenses, adjTotals);
  const consignedTotals = accumulate(lines.filter((r) => r.owner !== SELF_OWNER), 0, NO_ADJ);

  const showMap = new Map<string, LineResult[]>();
  for (const r of lines) {
    const k = r.line.show ?? NO_SHOW_LABEL;
    const arr = showMap.get(k) ?? [];
    arr.push(r);
    showMap.set(k, arr);
  }
  for (const k of showAdj.keys()) if (!showMap.has(k)) showMap.set(k, []);
  const byShow: ShowResult[] = [...showMap.entries()]
    .map(([show, rs]) => {
      // Only expenses tied to a show are attributed per show; period-wide expenses live in totals.
      const exp = ws.expenses.filter((e) => e.show !== null && e.show === show);
      const dates = rs.map((r) => r.line.date).filter((d): d is string => !!d).sort();
      return {
        show,
        firstDate: dates[0] ?? null,
        totals: accumulate(rs, exp.reduce((a, e) => a + e.amount, 0), showAdj.get(show) ?? NO_ADJ),
      };
    })
    .sort((a, b) => (a.firstDate ?? "9999").localeCompare(b.firstDate ?? "9999") || a.show.localeCompare(b.show));

  const closedSaleLines = new Set<string>();
  for (const s of ws.settlements ?? []) for (const e of s.entries) if (e.kind === "sale" && e.lineId) closedSaleLines.add(e.lineId);
  const consignors: ConsignorResult[] = ws.consignors.map((c) => {
    const rs = lines.filter((r) => r.owner === c.id);
    const active = rs.filter((r) => !r.excluded);
    const payouts = ws.payouts.filter((p) => p.consignorId === c.id).sort((a, b) => a.date.localeCompare(b.date));
    const owed = active.reduce((a, r) => a + r.consignorShare, 0);
    const paid = payouts.reduce((a, p) => a + p.amount, 0);
    return {
      consignor: c,
      lines: rs,
      itemsSold: active.length,
      gross: active.reduce((a, r) => a + r.gross - r.refund, 0),
      splitBase: active.reduce((a, r) => a + (r.splitBase ?? 0), 0),
      owed,
      clawbacks: active.reduce((a, r) => a + r.clawback, 0),
      // Re-audit V2 M2/m9: count per line with the line's OWN rule version, and only lines still open
      // (a closed statement is final by definition) — so it equals the draft's missing-cost blockers.
      linesMissingCost: active.filter((r) => {
        if (r.cost !== null || !r.line) return false;
        if (closedSaleLines.has(r.line.id)) return false;
        const v = c.rules.find((x) => x.id === r.ruleVersionId);
        return (v?.base ?? c.rule.base) === "after_fees_and_costs";
      }).length,
      paid,
      balance: owed - paid,
      payouts,
    };
  });

  const feeSourceSummary = { file: 0, estimated: 0, none: 0 };
  for (const r of lines) if (!r.excluded) feeSourceSummary[r.feeSource]++;

  return {
    totals,
    ownTotals,
    consignedTotals,
    lines,
    byShow,
    consignors,
    adjustments: adjustmentsOut,
    reconciliation,
    issues: [...lines.flatMap((r) => r.issues), ...adjIssues],
    feeSourceSummary,
  };
}

/**
 * Compare LiveSplit's net with the net the file itself states.
 * File side: Σ of the net column over EVERY row read from each import (rejected and cancelled rows
 * included, signs as written) — so anything we dropped or excluded shows up as a difference instead
 * of silently vanishing from both sides. Per line we also compare the file's net with our net before
 * refund rows (refund rows carry their own file amounts).
 */
function reconcile(lines: readonly LineResult[], ws: Workspace, adj: AdjustmentTotals): Reconciliation {
  const active = lines.filter((r) => !r.excluded);
  const importsOk = ws.imports.length > 0 && ws.imports.every((i) => typeof i.fileNet === "number");
  const available = importsOk && active.length > 0 && active.every((r) => r.line.sourceNet !== null && r.feeSource === "file");
  let mismatchedLines = 0;
  let linesCompared = 0;
  for (const r of active) {
    if (r.line.sourceNet === null || r.feeSource !== "file") continue;
    linesCompared++;
    const ours = r.netAfterFees + r.refundFromAdjustments;
    if (Math.abs(r.line.sourceNet - ours) > 1) {
      mismatchedLines++;
      r.issues.push({
        code: "source_net_mismatch",
        severity: "warning",
        row: r.line.sourceRow,
        lineId: r.line.id,
        message: `Order ${r.line.orderId}: the file says ${(r.line.sourceNet / 100).toFixed(2)} but price − refunds − fees − shipping = ${(ours / 100).toFixed(2)}. Something in this row isn't in a mapped column.`,
      });
    }
  }
  const fileTotal = ws.imports.reduce((a, i) => a + (i.fileNet ?? 0), 0);
  const computedTotal = active.reduce((a, r) => a + r.netAfterFees, 0) + adj.tips + adj.other - adj.unmatchedRefunds;
  return {
    available,
    linesCompared,
    fileTotal,
    computedTotal,
    difference: computedTotal - fileTotal,
    mismatchedLines,
  };
}
