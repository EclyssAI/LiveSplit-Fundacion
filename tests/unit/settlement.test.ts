/**
 * TASK 04 regression suite: versioned rules, settlement lifecycle and data-contract edge cases.
 * Expected values are computed by hand in the comments (integer cents).
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { computeLedger } from "@/core/engine";
import { statementsFor, StatementBlockedError, weekEnd } from "@/core/settlement";
import {
  addConsignor,
  changeRule,
  closeConsignorStatement,
  commitImport,
  createWorkspace,
  MappingError,
  previewImport,
  recordPayout,
  removeImport,
  removePayout,
  setCost,
  setOwner,
} from "@/core/workspace";
import type { Workspace } from "@/core/types";

const H = [
  "Transaction Completed at UTC", "Order Placed At UTC", "Transaction Type", "Order ID", "Listing Title",
  "Post Coupon Price", "Shipping Fee", "Commission Fee", "Payment Processing Fee", "Transaction Amount",
  "Ledger Transaction ID", "Cost of Goods", "Transaction Currency",
].join(",");
const money = (c: number) => (c / 100).toFixed(2);
/** sale row: price/comm/proc in cents; net = price − comm − proc */
const sale = (tx: string, order: string, title: string, placed: string, completed: string, price: number, comm: number, proc: number, cost = "") =>
  [`${completed}T23:00:00Z`, `${placed}T20:00:00Z`, "Order Earnings", order, title, money(price), "0.00", money(comm), money(proc), money(price - comm - proc), tx, cost, "USD"].join(",");
const adj = (tx: string, type: string, order: string, completed: string, amount: number, currency = "USD") =>
  [`${completed}T12:00:00Z`, "", type, order, "", "", "", "", "", money(amount), tx, "", currency].join(",");
const file = (...rows: string[]) => `${H}\n${rows.join("\n")}\n`;
function load(ws: Workspace, csv: string) {
  const pv = previewImport("t.csv", csv);
  return commitImport(ws, pv, pv.detected.mapping);
}
const JD60 = { name: "Jordan", tag: "JD", rule: { consignorBps: 6000, base: "after_fees" as const } };

/** S1: $100 sale, fees 8.00 + 3.20 → net 88.80 → 60% = 53.28 */
function closedAndPaid() {
  let ws = load(createWorkspace(), file(sale("T1", "A1", "Card [JD]", "2026-11-03", "2026-11-04", 10000, 800, 320))).workspace;
  ws = addConsignor(ws, JD60);
  const id = ws.consignors[0]!.id;
  ws = closeConsignorStatement(ws, id, "2026-11-08", { now: "2026-11-09T00:00:00Z" });
  const s1 = ws.settlements![0]!;
  ws = recordPayout(ws, { consignorId: id, amount: s1.closingBalance, date: "2026-11-09", note: "Zelle", settlementId: s1.id });
  return { ws, id, s1 };
}

describe("1. rule change after payment", () => {
  it("can't start inside a closed period; old sales keep their rule; closed statement unchanged", () => {
    const { ws: ws0, id, s1 } = closedAndPaid();
    expect(s1.closingBalance).toBe(5328);
    expect(() => changeRule(ws0, id, { rule: { consignorBps: 7000, base: "after_fees" }, effectiveFrom: "2026-11-05" })).toThrow(/closed/);
    let ws = changeRule(ws0, id, { rule: { consignorBps: 7000, base: "after_fees" }, note: "Raised to 70%" });
    const versions = ws.consignors[0]!.rules;
    expect(versions).toHaveLength(2);
    expect(versions[1]!.effectiveFrom).toBe("2026-11-09"); // day after the last closed period
    expect(versions[1]!.supersedes).toBe(versions[0]!.id);
    // S2 placed after the change: 50.00 − 4.00 − 1.75 = 44.25 → 70% = 30.975 → 30.98
    // S3 placed BEFORE the change but completed after: 20.00 − 1.60 − 0.88 = 17.52 → 60% = 10.512 → 10.51
    ws = load(ws, file(
      sale("T2", "A2", "Card [JD]", "2026-11-10", "2026-11-11", 5000, 400, 175),
      sale("T3", "A3", "Card [JD]", "2026-11-08", "2026-11-10", 2000, 160, 88),
    )).workspace;
    const st = statementsFor(ws, computeLedger(ws), id);
    expect(st.closed[0]!.entries).toEqual(s1.entries);
    expect(st.closed[0]!.status).toBe("PAID");
    expect(st.closed[0]!.pendingCorrection).toBe(0);
    const byOrder = Object.fromEntries(st.draft.entries.map((e) => [e.orderId, e]));
    expect(byOrder.A2!.amount).toBe(3098);
    expect(byOrder.A2!.consignorBps).toBe(7000);
    expect(byOrder.A3!.amount).toBe(1051);
    expect(byOrder.A3!.consignorBps).toBe(6000);
    // opening 53.28 + period 41.49 − payout 53.28 (recorded after close) = 41.49
    expect(st.draft.openingBalance).toBe(5328);
    expect(st.draft.closingBalance).toBe(3098 + 1051);
  });
});

describe("2–3. refund after close, partial and full", () => {
  it("a partial refund after close posts a delta on the next statement with the ORIGINAL rule", () => {
    let { ws, id, s1 } = closedAndPaid();
    ws = changeRule(ws, id, { rule: { consignorBps: 7000, base: "after_fees" } });
    // refund −20.00 (< net 88.80 → partial): base 68.80 → 60% = 41.28 → delta −12.00 (not 70%)
    ws = load(ws, file(adj("R1", "Order Refund", "A1", "2026-11-12", -2000))).workspace;
    const st = statementsFor(ws, computeLedger(ws), id);
    const r = st.draft.entries.find((e) => e.kind === "refund")!;
    expect(r.amount).toBe(-1200);
    expect(r.consignorBps).toBe(6000);
    expect(r.date).toBe("2026-11-12");
    expect(st.closed[0]!.entries).toEqual(s1.entries);
    expect(st.closed[0]!.closingBalance).toBe(5328);
    expect(st.draft.closingBalance).toBe(5328 - 1200 - 5328); // opening + refund − payout = −12.00 (owes back)
  });

  it("a full refund (debit ≥ net) removes the whole share", () => {
    let { ws, id } = closedAndPaid();
    ws = load(ws, file(adj("R2", "Order Refund", "A1", "2026-11-12", -(8880 + 320)))).workspace;
    const st = statementsFor(ws, computeLedger(ws), id);
    expect(st.draft.entries.find((e) => e.kind === "refund")!.amount).toBe(-5328);
  });

  it("an appealed refund restores the share; refund shipping costs are never split", () => {
    let { ws, id } = closedAndPaid();
    ws = load(ws, file(
      adj("R3", "Order Refund", "A1", "2026-11-12", -9200),
      adj("R4", "Order Refund Shipping Costs", "A1", "2026-11-12", -599),
      adj("R5", "Appealed Order Refund", "A1", "2026-11-20", 9200),
    )).workspace;
    const l = computeLedger(ws);
    const st = statementsFor(ws, l, id);
    const kinds = st.draft.entries.map((e) => [e.kind, e.amount]);
    expect(kinds).toEqual([["refund", -5328], ["refund_reversal", 5328]]);
    expect(l.totals.otherAdjustments).toBe(-599); // seller-level shipping cost
  });
});

describe("4–5. duplicate and overlapping imports", () => {
  it("same file twice adds nothing", () => {
    const csv = file(sale("T1", "A1", "Card [JD]", "2026-11-03", "2026-11-04", 10000, 800, 320));
    const a = load(createWorkspace(), csv);
    const b = load(a.workspace, csv);
    expect(b.batch.accepted).toBe(0);
    expect(b.batch.duplicates).toBe(1);
  });

  it("overlapping exports keep one copy of each ledger transaction; two transactions of one order stay distinct", () => {
    const f1 = file(sale("T1", "A1", "Card", "2026-11-03", "2026-11-04", 10000, 800, 320), adj("T2", "Order Refund", "A1", "2026-11-05", -1000));
    const f2 = file(adj("T2", "Order Refund", "A1", "2026-11-05", -1000), sale("T3", "A9", "Card", "2026-11-06", "2026-11-07", 2000, 160, 88));
    const a = load(createWorkspace(), f1);
    const b = load(a.workspace, f2);
    expect(b.batch.duplicates).toBe(1);
    expect(b.workspace.lines).toHaveLength(2);
    expect(b.workspace.adjustments).toHaveLength(1);
    expect(computeLedger(b.workspace).reconciliation.difference).toBe(0);
  });

  it("a repeated ledger transaction id inside one file is skipped with a warning", () => {
    const out = load(createWorkspace(), file(sale("T1", "A1", "Card", "2026-11-03", "2026-11-04", 10000, 800, 320), sale("T1", "A1", "Card", "2026-11-03", "2026-11-04", 10000, 800, 320)));
    expect(out.batch.accepted).toBe(1);
    expect(out.issues.some((i) => i.code === "duplicate_transaction_id")).toBe(true);
  });
});

describe("6–7. unknown cost vs cost explicitly $0", () => {
  const costRule = { name: "Kim", tag: "KM", rule: { consignorBps: 6000, base: "after_fees_and_costs" as const } };
  it("unknown cost blocks closing; the result is not final anywhere", () => {
    let ws = load(createWorkspace(), file(sale("T1", "A1", "Card [KM]", "2026-11-03", "2026-11-04", 10000, 800, 320))).workspace;
    ws = addConsignor(ws, costRule);
    const id = ws.consignors[0]!.id;
    const l = computeLedger(ws);
    const st = statementsFor(ws, l, id);
    expect(st.draft.status).toBe("NEEDS_REVIEW");
    expect(st.draft.blockers.map((b) => b.code)).toEqual(["missing_cost"]);
    expect(l.consignors[0]!.linesMissingCost).toBe(1);
    expect(l.totals.profitComplete).toBe(false);
    expect(() => closeConsignorStatement(ws, id, "2026-11-08")).toThrow(StatementBlockedError);
  });

  it("cost set to $0 is known: no blocker, closes, share on full net (88.80 × 60% = 53.28)", () => {
    let ws = load(createWorkspace(), file(sale("T1", "A1", "Card [KM]", "2026-11-03", "2026-11-04", 10000, 800, 320))).workspace;
    ws = addConsignor(ws, costRule);
    const id = ws.consignors[0]!.id;
    ws = setCost(ws, [ws.lines[0]!.id], 0);
    const st = statementsFor(ws, computeLedger(ws), id);
    expect(st.draft.blockers).toEqual([]);
    ws = closeConsignorStatement(ws, id, "2026-11-08");
    expect(ws.settlements![0]!.closingBalance).toBe(5328);
  });

  it("a file Cost of Goods of 0.00 counts as known $0; an empty cell stays unknown", () => {
    let ws = load(createWorkspace(), file(
      sale("T1", "A1", "Card [KM]", "2026-11-03", "2026-11-04", 10000, 800, 320, "0.00"),
      sale("T2", "A2", "Card [KM]", "2026-11-03", "2026-11-04", 10000, 800, 320, ""),
    )).workspace;
    ws = addConsignor(ws, costRule);
    const l = computeLedger(ws);
    expect(l.lines.map((r) => r.cost)).toEqual([0, null]);
    expect(statementsFor(ws, l, ws.consignors[0]!.id).draft.blockers).toHaveLength(1);
  });
});

describe("8. cent rounding", () => {
  it("each sale is rounded half away from zero; totals are the sum of rounded lines", () => {
    // three sales with net 1.01 at 33.33% → 101 × 3333 / 10000 = 33.66 → 34 each → 1.02 total
    let ws = load(createWorkspace(), file(
      sale("T1", "A1", "x [RR]", "2026-11-03", "2026-11-04", 101, 0, 0),
      sale("T2", "A2", "x [RR]", "2026-11-03", "2026-11-04", 101, 0, 0),
      sale("T3", "A3", "x [RR]", "2026-11-03", "2026-11-04", 101, 0, 0),
      sale("T4", "A4", "y [HC]", "2026-11-03", "2026-11-04", 3, 0, 0),
    )).workspace;
    ws = addConsignor(ws, { name: "R", tag: "RR", rule: { consignorBps: 3333, base: "after_fees" } });
    ws = addConsignor(ws, { name: "H", tag: "HC", rule: { consignorBps: 5000, base: "after_fees" } });
    const l = computeLedger(ws);
    const r = statementsFor(ws, l, ws.consignors[0]!.id).draft;
    expect(r.entries.map((e) => e.amount)).toEqual([34, 34, 34]);
    expect(r.closingBalance).toBe(102);
    expect(statementsFor(ws, l, ws.consignors[1]!.id).draft.closingBalance).toBe(2); // 1.5¢ → 2¢
    for (const line of l.lines) expect(line.consignorShare + line.sellerShare).toBe(line.netAfterFees);
  });
});

describe("9 + 12. negative adjustments and preserved history", () => {
  it("moving a closed sale away creates a linked negative correction once; the closed snapshot never changes", () => {
    let { ws, id, s1 } = closedAndPaid();
    const frozen = JSON.stringify(ws.settlements);
    ws = setOwner(ws, [ws.lines[0]!.id], "self");
    let st = statementsFor(ws, computeLedger(ws), id);
    const corr = st.draft.entries.find((e) => e.kind === "correction")!;
    expect(corr.amount).toBe(-5328);
    expect(corr.correctsSettlementId).toBe(s1.id);
    expect(st.closed[0]!.pendingCorrection).toBe(-5328);
    expect(JSON.stringify(ws.settlements)).toBe(frozen);
    // opening 53.28 + correction −53.28 − payout 53.28 = −53.28 (overpaid → deduct from next payout)
    expect(st.draft.closingBalance).toBe(-5328);
    ws = closeConsignorStatement(ws, id, "2026-11-15");
    st = statementsFor(ws, computeLedger(ws), id);
    expect(st.closed[1]!.status).toBe("PAID"); // nothing due
    expect(st.closed[1]!.closingBalance).toBe(-5328);
    expect(st.draft.entries.filter((e) => e.kind === "correction")).toHaveLength(0); // not repeated
    expect(st.draft.openingBalance).toBe(-5328);
    expect(JSON.stringify(st.closed[0]!.entries)).toBe(JSON.stringify(s1.entries));
  });

  it("a closed statement's payment and its file can't be deleted", () => {
    const { ws } = closedAndPaid();
    const pay = ws.payouts[0]!;
    // the payout was recorded after close, so it isn't in snapshot #1 and can still be removed…
    expect(() => removePayout(ws, pay.id)).not.toThrow();
    // …but the file whose rows are in a closed statement is locked
    expect(() => removeImport(ws, ws.imports[0]!.id)).toThrow(/closed statement/);
  });
});

describe("10. transactions without a known association", () => {
  it("unmatched refunds and shipment charges stay with the seller, never on a consignor statement", () => {
    let ws = load(createWorkspace(), file(
      sale("T1", "A1", "Card [JD]", "2026-11-03", "2026-11-04", 10000, 800, 320),
      adj("R9", "Order Refund", "ZZZ", "2026-11-05", -1500),
      adj("S1", "Shipping Charge", "", "2026-11-05", -340),
    )).workspace;
    ws = addConsignor(ws, JD60);
    const l = computeLedger(ws);
    const st = statementsFor(ws, l, ws.consignors[0]!.id);
    expect(st.draft.entries.map((e) => e.kind)).toEqual(["sale"]);
    expect(l.totals.unmatchedRefunds).toBe(1500);
    expect(l.totals.otherAdjustments).toBe(-340);
    expect(l.reconciliation.difference).toBe(0);
  });
});

describe("11. partial payment", () => {
  it("CLOSED → PARTIALLY_PAID → PAID", () => {
    let ws = load(createWorkspace(), file(sale("T1", "A1", "Card [JD]", "2026-11-03", "2026-11-04", 10000, 800, 320))).workspace;
    ws = addConsignor(ws, JD60);
    const id = ws.consignors[0]!.id;
    ws = closeConsignorStatement(ws, id, "2026-11-08");
    const sid = ws.settlements![0]!.id;
    expect(statementsFor(ws, computeLedger(ws), id).closed[0]!.status).toBe("CLOSED");
    ws = recordPayout(ws, { consignorId: id, amount: 2000, date: "2026-11-09", note: "", settlementId: sid });
    let c = statementsFor(ws, computeLedger(ws), id).closed[0]!;
    expect([c.status, c.paid, c.remaining]).toEqual(["PARTIALLY_PAID", 2000, 3328]);
    ws = recordPayout(ws, { consignorId: id, amount: 3328, date: "2026-11-10", note: "", settlementId: sid });
    c = statementsFor(ws, computeLedger(ws), id).closed[0]!;
    expect([c.status, c.remaining]).toEqual(["PAID", 0]);
  });
});

describe("data contract", () => {
  const fx = (n: string) => readFileSync(path.resolve(__dirname, "../../fixtures", n), "utf8");

  it("rows in another currency are set aside, never summed", () => {
    const out = load(createWorkspace(), file(sale("T1", "A1", "Card", "2026-11-03", "2026-11-04", 10000, 800, 320), adj("C1", "Tips", "", "2026-11-05", 700, "CAD")));
    expect(out.batch.segregated).toEqual([{ currency: "CAD", rows: 1, net: 700 }]);
    expect(out.workspace.adjustments).toHaveLength(0);
    expect(out.issues.some((i) => i.code === "currency_unsupported")).toBe(true);
    expect(computeLedger(out.workspace).reconciliation.difference).toBe(0);
  });

  it("Ledger exports (net only) and Seller API reports are rejected with a clear reason", () => {
    for (const [name, re] of [["synthetic-whatnot-ledger-export.csv", /Ledger/], ["synthetic-whatnot-api-financial-report.csv", /Seller API/]] as const) {
      const pv = previewImport(name, fx(name));
      expect(pv.detected.format.supported).toBe(false);
      expect(() => commitImport(createWorkspace(), pv, pv.detected.mapping)).toThrow(MappingError);
      expect(() => commitImport(createWorkspace(), pv, pv.detected.mapping)).toThrow(re);
    }
  });

  it("Title Case (documented names) and UPPER_SNAKE spellings give identical results", () => {
    const a = load(createWorkspace(), fx("synthetic-whatnot-weekly-orders-2026-w46.csv"));
    const b = load(createWorkspace(), fx("synthetic-whatnot-weekly-orders-2026-w46-upper-snake.csv"));
    expect(a.batch.format).toBe("whatnot_weekly_orders");
    expect(b.batch.format).toBe("whatnot_weekly_orders");
    const la = computeLedger(a.workspace);
    const lb = computeLedger(b.workspace);
    expect(lb.totals).toEqual(la.totals);
    expect(la.reconciliation.difference).toBe(0);
  });

  it("week-48 edge file: appeal restores Marcus's share, refund shipping stays with seller, CAD set aside, duplicate tx skipped", () => {
    let ws = createWorkspace();
    for (const w of ["w46", "w47", "w48-edge-cases"]) ws = load(ws, fx(`synthetic-whatnot-weekly-orders-2026-${w}.csv`)).workspace;
    ws = addConsignor(ws, { name: "Marcus", tag: "MR", rule: { consignorBps: 7000, base: "after_fees" } });
    const l = computeLedger(ws);
    const refunded = l.lines.find((r) => r.line.orderId === "SYN-41013")!;
    expect(refunded.refundFromAdjustments).toBe(0); // refund − appeal = 0
    expect(refunded.clawback).toBe(0);
    expect(ws.imports[2]!.segregated).toEqual([{ currency: "CAD", rows: 1, net: 700 }]);
    expect(ws.imports[2]!.duplicates).toBe(1);
    expect(l.reconciliation.difference).toBe(0);
  });

  it("weeks end on Sunday (Whatnot weekly report: Monday–Sunday UTC)", () => {
    expect(weekEnd("2026-11-09")).toBe("2026-11-15");
    expect(weekEnd("2026-11-15")).toBe("2026-11-15");
  });
});

describe("exports carry the not-final caveat and closed-statement immutability", () => {
  it("draft with unknown cost → CSV + PDF say NOT FINAL; closed → 'never recalculated'", async () => {
    const { draftView, closedView } = await import("@/core/settlement");
    const { statementViewToCsv, statementViewToPdf } = await import("@/core/export");
    let ws = load(createWorkspace(), file(sale("T1", "A1", "Card [KM]", "2026-11-03", "2026-11-04", 10000, 800, 320))).workspace;
    ws = addConsignor(ws, { name: "Kim", tag: "KM", rule: { consignorBps: 6000, base: "after_fees_and_costs" } });
    const id = ws.consignors[0]!.id;
    let st = statementsFor(ws, computeLedger(ws), id);
    const csv = statementViewToCsv(draftView(st));
    expect(csv).toMatch(/NOT FINAL/);
    expect(csv).toMatch(/A1/);
    const pdf = await statementViewToPdf(draftView(st), { sellerName: "", generatedAt: "2026-12-01" });
    expect(Buffer.from(pdf.slice(0, 5)).toString()).toBe("%PDF-");
    ws = setCost(ws, [ws.lines[0]!.id], 0);
    ws = closeConsignorStatement(ws, id, "2026-11-08", { now: "2026-11-09T00:00:00Z" });
    st = statementsFor(ws, computeLedger(ws), id);
    const closedCsv = statementViewToCsv(closedView(st, 1));
    expect(closedCsv).toMatch(/never recalculated/);
    expect(closedCsv).not.toMatch(/NOT FINAL/);
  });
});

describe("audit V2 regressions (docs/audit/FINANCIAL_AUDIT_V2.md)", () => {
  it("M1: an unpaid balance carried into the next statement is due only once", () => {
    let ws = load(createWorkspace(), file(sale("T1", "A1", "Card [JD]", "2026-11-03", "2026-11-04", 10000, 800, 320))).workspace;
    ws = addConsignor(ws, JD60);
    const id = ws.consignors[0]!.id;
    ws = closeConsignorStatement(ws, id, "2026-11-08", { now: "2026-11-30T00:00:00Z" });
    const s1 = ws.settlements![0]!;
    ws = recordPayout(ws, { consignorId: id, amount: 2000, date: "2026-11-09", note: "", settlementId: s1.id });
    // 50.00 − 4.00 − 1.75 = 44.25 × 60% = 26.55; #2 closing = 53.28 + 26.55 − 20.00 = 59.83
    ws = load(ws, file(sale("T2", "A2", "Card [JD]", "2026-11-10", "2026-11-11", 5000, 400, 175))).workspace;
    ws = closeConsignorStatement(ws, id, "2026-11-15", { now: "2026-11-30T00:00:00Z" });
    const st = statementsFor(ws, computeLedger(ws), id);
    expect(st.closed[1]!.closingBalance).toBe(5983);
    expect(st.closed[0]!.remaining).toBe(0);
    expect(st.closed[0]!.carriedTo).toBe(2);
    expect(st.closed.reduce((a, s) => a + s.remaining, 0)).toBe(5983);
    expect(() => recordPayout(ws, { consignorId: id, amount: 3328, date: "2026-11-16", note: "", settlementId: s1.id })).toThrow(/carried into statement #2/);
  });

  it("M2: a file whose refund rows are in a closed statement can't be removed", () => {
    let { ws, id } = closedAndPaid();
    const r = load(ws, file(adj("R1", "Order Refund", "A1", "2026-11-12", -1000)));
    ws = closeConsignorStatement(r.workspace, id, "2026-11-15", { now: "2026-11-30T00:00:00Z" });
    expect(() => removeImport(ws, r.batch.id)).toThrow(/closed statement/);
  });

  it("m1: can't close into the future", () => {
    let ws = load(createWorkspace(), file(sale("T1", "A1", "Card [JD]", "2026-11-03", "2026-11-04", 10000, 800, 320))).workspace;
    ws = addConsignor(ws, JD60);
    expect(() => closeConsignorStatement(ws, ws.consignors[0]!.id, "2099-12-31", { now: "2026-12-01T00:00:00Z" })).toThrow(/can't be closed past/);
  });

  it("m2: a sale ordered before the first rule version blocks closing", () => {
    let ws = load(createWorkspace(), file(sale("T1", "A1", "Card [JD]", "2026-11-03", "2026-11-04", 10000, 800, 320))).workspace;
    ws = addConsignor(ws, { ...JD60, effectiveFrom: "2026-11-10" });
    const st = statementsFor(ws, computeLedger(ws), ws.consignors[0]!.id);
    expect(st.draft.blockers.map((b) => b.code)).toContain("no_rule_in_force");
  });

  it("m3: an undated refund lands on the open statement, not as a correction to a closed one", () => {
    let { ws, id } = closedAndPaid();
    ws = load(ws, `Transaction Type,Order ID,Transaction Amount,Ledger Transaction ID,Post Coupon Price\nOrder Refund,A1,-10.00,R7,\n`).workspace;
    const st = statementsFor(ws, computeLedger(ws), id);
    expect(st.draft.entries.map((e) => e.kind)).toEqual(["refund"]);
    expect(st.closed[0]!.pendingCorrection).toBe(0);
  });

  it("m4: the tag of a consignor with closed statements can't change", async () => {
    const { updateConsignor } = await import("@/core/workspace");
    const { ws, id } = closedAndPaid();
    expect(() => updateConsignor(ws, id, { tag: "ZZ" })).toThrow(/tag can't change/);
    expect(() => updateConsignor(ws, id, { name: "Jordan B." })).not.toThrow();
  });

  it("m5: a new rule can't re-price a closed sale whose ORDER date is later than the period end", () => {
    let ws = load(createWorkspace(), file(sale("T1", "A1", "Card [JD]", "2026-11-12", "2026-11-04", 10000, 800, 320))).workspace;
    ws = addConsignor(ws, JD60);
    const id = ws.consignors[0]!.id;
    ws = closeConsignorStatement(ws, id, "2026-11-08", { now: "2026-11-30T00:00:00Z" });
    expect(() => changeRule(ws, id, { rule: { consignorBps: 9000, base: "after_fees" }, effectiveFrom: "2026-11-09" })).toThrow(/ordered on 2026-11-12/);
    expect(() => changeRule(ws, id, { rule: { consignorBps: 9000, base: "after_fees" }, effectiveFrom: "2026-11-13" })).not.toThrow();
  });

  it("m7: a refund on a multi-item order needs an explicit acknowledgement to close", () => {
    let ws = load(createWorkspace(), file(
      sale("T1", "A1", "Own pack", "2026-11-03", "2026-11-04", 2000, 160, 88),
      sale("T2", "A1", "Card [JD]", "2026-11-03", "2026-11-04", 10000, 800, 320),
      adj("R1", "Order Refund", "A1", "2026-11-05", -500),
    )).workspace;
    ws = addConsignor(ws, JD60);
    const id = ws.consignors[0]!.id;
    expect(statementsFor(ws, computeLedger(ws), id).draft.blockers.map((b) => b.code)).toEqual(["refund_allocation"]);
    expect(() => closeConsignorStatement(ws, id, "2026-11-08", { now: "2026-11-30T00:00:00Z" })).toThrow(StatementBlockedError);
    ws = closeConsignorStatement(ws, id, "2026-11-08", { now: "2026-11-30T00:00:00Z", acknowledgeWarnings: true });
    expect(ws.settlements![0]!.acknowledgements[0]).toMatch(/first item/);
  });
});

describe("re-audit V2 product M2/m9: NOT FINAL count follows each sale's own rule version", () => {
  it("only sales priced with an after-costs version count; equals the draft's missing-cost blockers", async () => {
    const { statementToCsv } = await import("@/core/export");
    let ws = load(createWorkspace(), file(
      sale("T1", "A1", "Card [TK]", "2026-11-03", "2026-11-04", 4000, 320, 146),
      sale("T2", "A2", "Card [TK]", "2026-11-20", "2026-11-21", 4000, 320, 146),
    )).workspace;
    ws = addConsignor(ws, { name: "Tasha", tag: "TK", rule: { consignorBps: 6000, base: "gross" } });
    const id = ws.consignors[0]!.id;
    ws = changeRule(ws, id, { rule: { consignorBps: 6500, base: "after_fees_and_costs" }, effectiveFrom: "2026-11-16" });
    const l = computeLedger(ws);
    const st = statementsFor(ws, l, id);
    expect(l.consignors[0]!.linesMissingCost).toBe(1);
    expect(st.draft.blockers.filter((b) => b.code === "missing_cost")).toHaveLength(1);
    const csv = statementToCsv(l.consignors[0]!);
    expect(csv).toMatch(/LEDGER \(ALL WEEKS\)/);
    const shareCells = csv.split("\r\n").filter((r) => r.startsWith("A1,") || r.startsWith("A2,")).map((r) => r.split(",")[10]);
    expect(shareCells).toEqual(["60%", "65%"]);
  });
});

describe("re-audit V2 tech MJ-1/MJ-2", () => {
  it("MJ-1: an undated refund is posted once; after closing it never reappears; drafts always have an end date", () => {
    let { ws, id } = closedAndPaid();
    ws = load(ws, `Transaction Type,Order ID,Transaction Amount,Ledger Transaction ID,Post Coupon Price\nOrder Refund,A1,-10.00,R7,\n`).workspace;
    let st = statementsFor(ws, computeLedger(ws), id);
    expect(st.draft.entries.map((e) => e.kind)).toEqual(["refund"]);
    expect(st.draft.periodEnd).not.toBeNull();
    ws = closeConsignorStatement(ws, id, st.draft.periodEnd!, { now: `${st.draft.periodEnd}T12:00:00Z` });
    st = statementsFor(ws, computeLedger(ws), id);
    expect(st.draft.entries).toEqual([]);
    expect(st.closed.every((s) => s.pendingCorrection === 0)).toBe(true);
  });

  it("MJ-2: a file whose rows reached a closed period through a correction can't be removed", () => {
    let { ws, id } = closedAndPaid(); // #1 closed through 2026-11-08
    // late-imported sale dated INSIDE the closed period → correction on #2
    const late = load(ws, file(sale("T9", "A9", "Card [JD]", "2026-11-05", "2026-11-06", 3000, 240, 117)));
    ws = closeConsignorStatement(late.workspace, id, "2026-11-15", { now: "2026-12-01T00:00:00Z" });
    expect(ws.settlements![1]!.entries.some((e) => e.kind === "correction")).toBe(true);
    expect(() => removeImport(ws, late.batch.id)).toThrow(/closed statements/);
  });
});

describe("re-audit V2C N1: payments alone never open a closable period", () => {
  it("after #1 is paid with no new sales, nothing can be closed and later sales arrive as normal entries", () => {
    let { ws, id } = closedAndPaid(); // #1 through 2026-11-08, paid after close
    let st = statementsFor(ws, computeLedger(ws), id);
    expect(st.draft.entries).toEqual([]);
    expect(st.draft.suggestedEnds).toEqual([]);
    expect(() => closeConsignorStatement(ws, id, "2026-11-29", { now: "2026-12-01T00:00:00Z" })).toThrow(/nothing to close/);
    // a later week's sale is an ordinary sale entry with its Order ID, not a correction
    ws = load(ws, file(sale("T5", "A5", "Card [JD]", "2026-11-23", "2026-11-24", 5000, 400, 175))).workspace;
    st = statementsFor(ws, computeLedger(ws), id);
    expect(st.draft.entries.map((e) => [e.kind, e.orderId])).toEqual([["sale", "A5"]]);
    expect(() => closeConsignorStatement(ws, id, "2026-12-06", { now: "2026-12-07T00:00:00Z" })).toThrow(/can't be closed past 2026-11-29/);
    expect(() => closeConsignorStatement(ws, id, "2026-11-29", { now: "2026-12-07T00:00:00Z" })).not.toThrow();
  });
});

describe("re-audit V2C n2/n3/n6: statements explain the base, the carried amount and who a payment was for", () => {
  it("CSV shows the per-sale base breakdown; carried line shows the real unpaid amount; carried status follows the next statement", async () => {
    const { draftView, closedView } = await import("@/core/settlement");
    const { statementViewToCsv } = await import("@/core/export");
    let ws = load(createWorkspace(), file(sale("T1", "A1", "Card [KM]", "2026-11-03", "2026-11-04", 19700, 1576, 659, "120.00"))).workspace;
    ws = addConsignor(ws, { name: "Kim", tag: "KM", rule: { consignorBps: 6000, base: "after_fees_and_costs" } });
    const id = ws.consignors[0]!.id;
    ws = closeConsignorStatement(ws, id, "2026-11-08", { now: "2026-11-30T00:00:00Z" });
    const s1 = ws.settlements![0]!;
    // 197.00 − 15.76 − 6.59 − 120.00 = 54.65 → 60% = 32.79
    expect(s1.closingBalance).toBe(3279);
    ws = recordPayout(ws, { consignorId: id, amount: 2000, date: "2026-11-09", note: "Zelle", settlementId: s1.id });
    let st = statementsFor(ws, computeLedger(ws), id);
    expect(statementViewToCsv(closedView(st, 1))).toMatch(/Sale \$197\.00 - fees \$22\.35 - cost \$120\.00 = base \$54\.65/);
    expect(statementViewToCsv(draftView(st))).toMatch(/for statement #1/);
    ws = load(ws, file(sale("T2", "A2", "Card [KM]", "2026-11-10", "2026-11-11", 5000, 400, 175, "0.00"))).workspace;
    ws = closeConsignorStatement(ws, id, "2026-11-15", { now: "2026-11-30T00:00:00Z" });
    st = statementsFor(ws, computeLedger(ws), id);
    const csv1 = statementViewToCsv(closedView(st, 1));
    expect(csv1).toMatch(/Unpaid \$12\.79 carried into statement #2/);
    expect(csv1).not.toMatch(/rv_/);
    const s2 = st.closed[1]!;
    ws = recordPayout(ws, { consignorId: id, amount: s2.closingBalance, date: "2026-11-16", note: "", settlementId: s2.id });
    st = statementsFor(ws, computeLedger(ws), id);
    expect(st.closed.map((s) => s.status)).toEqual(["PAID", "PAID"]);
  });
});

describe("final fixes after re-audit V2C", () => {
  it("rejects impossible dates, over-payments, and applies an untied payment to the statement still due", () => {
    let ws = load(createWorkspace(), file(sale("T1", "A1", "Card [JD]", "2026-11-03", "2026-11-04", 10000, 800, 320))).workspace;
    ws = addConsignor(ws, JD60);
    const id = ws.consignors[0]!.id;
    ws = closeConsignorStatement(ws, id, "2026-11-08", { now: "2026-11-30T00:00:00Z" });
    const sid = ws.settlements![0]!.id;
    expect(() => recordPayout(ws, { consignorId: id, amount: 100, date: "2026-13-45", note: "" })).toThrow(/real date/);
    expect(() => closeConsignorStatement(ws, id, "2026-02-30")).toThrow(/real date/);
    expect(() => recordPayout(ws, { consignorId: id, amount: 9999, date: "2026-11-09", note: "", settlementId: sid })).toThrow(/more than the 53.28/);
    ws = recordPayout(ws, { consignorId: id, amount: 2000, date: "2026-11-09", note: "cash" });
    expect(ws.payouts[0]!.settlementId).toBe(sid);
    expect(statementsFor(ws, computeLedger(ws), id).closed[0]!.remaining).toBe(3328);
  });

  it("offers the Sunday ending the latest data's week once that week is over", () => {
    const ws = load(createWorkspace(), file(sale("T1", "A1", "Card [JD]", "2026-11-17", "2026-11-19", 5000, 400, 175))).workspace;
    const w2 = addConsignor(ws, JD60);
    const st = statementsFor(w2, computeLedger(w2), w2.consignors[0]!.id);
    expect(st.draft.suggestedEnds).toContain("2026-11-22");
  });
});
