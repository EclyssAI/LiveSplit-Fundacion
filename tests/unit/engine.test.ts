import { describe, expect, it } from "vitest";
import { computeLedger, computeLine, splitAmount } from "@/core/engine";
import { addConsignor, createWorkspace, recordPayout, setCost, setOwner, addExpense, updateSettings } from "@/core/workspace";
import type { SaleLine, Workspace } from "@/core/types";

let seq = 0;
function line(p: Partial<SaleLine> = {}): SaleLine {
  seq++;
  return {
    id: `ln_${seq}`,
    importId: "imp_1",
    sourceRow: seq,
    orderId: `O-${seq}`,
    date: "2026-11-01",
    show: "Sunday Night Breaks",
    title: `Item ${seq}`,
    sku: null,
    quantity: 1,
    itemPrice: 10000,
    shipping: 0,
    tax: 0,
    sellerShipping: 0,
    fileFees: { commission: null, processing: null, feeTax: null, other: null, total: null },
    refund: 0,
    fileCost: null,
    status: "completed",
    rawStatus: null,
    sourceNet: null,
    ...p,
  };
}

function ws(lines: SaleLine[], patch: Partial<Workspace> = {}): Workspace {
  return { ...createWorkspace(), lines, ...patch };
}

describe("briefing example: $100 sale, $10 refund, $9 fees, $5 cost, 60/40 after fees and costs", () => {
  it("produces 45.60 / 30.40 exactly", () => {
    const l = line({ itemPrice: 10000, refund: 1000, status: "partially_refunded", fileFees: { commission: null, processing: null, feeTax: null, other: null, total: 900 } });
    let w = ws([l]);
    w = addConsignor(w, { name: "Jordan", tag: "JD", rule: { consignorBps: 6000, base: "after_fees_and_costs" } });
    const cid = w.consignors[0]!.id;
    w = setOwner(w, [l.id], cid);
    w = setCost(w, [l.id], 500);
    const ledger = computeLedger(w);
    const r = ledger.lines[0]!;
    expect(r.gross).toBe(10000);
    expect(r.refund).toBe(1000);
    expect(r.fees.total).toBe(900);
    expect(r.netAfterFees).toBe(8100);
    expect(r.splitBase).toBe(7600);
    expect(r.consignorShare).toBe(4560);
    expect(r.sellerProfit).toBe(3040);
    expect(ledger.consignors[0]!.balance).toBe(4560);
  });

  it("changing the base changes the split", () => {
    const l = line({ refund: 1000, status: "partially_refunded", fileFees: { commission: null, processing: null, feeTax: null, other: null, total: 900 } });
    let w = ws([l]);
    w = addConsignor(w, { name: "Jordan", tag: "JD", rule: { consignorBps: 6000, base: "gross" } });
    w = setOwner(w, [l.id], w.consignors[0]!.id);
    w = setCost(w, [l.id], 500);
    const r = computeLedger(w).lines[0]!;
    expect(r.splitBase).toBe(9000); // 100 - 10
    expect(r.consignorShare).toBe(5400);
    expect(r.sellerProfit).toBe(8100 - 5400 - 500);
  });
});

describe("split rounding", () => {
  it("parts always sum to the base", () => {
    for (const base of [1, 3, 7, 101, 9999, 12345]) {
      for (const bps of [0, 3333, 5000, 6667, 7000, 10000]) {
        const s = splitAmount(base, { consignorBps: bps, base: "gross" });
        expect(s.consignor + s.seller).toBe(base);
      }
    }
  });
  it("rejects invalid percentages", () => {
    expect(() => splitAmount(100, { consignorBps: 10001, base: "gross" })).toThrow();
    expect(() => splitAmount(100, { consignorBps: -1, base: "gross" })).toThrow();
    expect(() => splitAmount(100, { consignorBps: 50.5, base: "gross" })).toThrow();
  });
});

describe("fees", () => {
  it("uses file fees and never adds an estimate on top", () => {
    const l = line({ fileFees: { commission: 800, processing: 320, feeTax: null, other: null, total: null } });
    const r = computeLedger(ws([l])).lines[0]!;
    expect(r.feeSource).toBe("file");
    expect(r.fees.total).toBe(1120);
  });

  it("prefers component columns over total and flags a mismatch", () => {
    const l = line({ fileFees: { commission: 800, processing: 320, feeTax: null, other: null, total: 1500 } });
    const r = computeLedger(ws([l])).lines[0]!;
    expect(r.fees.total).toBe(1120);
    expect(r.issues.some((i) => i.code === "fee_total_mismatch")).toBe(true);
  });

  it("estimates fees when the file has none, fixed fee once per order", () => {
    const a = line({ orderId: "O-X", itemPrice: 10000, shipping: 500 });
    const b = line({ orderId: "O-X", itemPrice: 2000 });
    const ledger = computeLedger(ws([a, b]));
    const [ra, rb] = ledger.lines;
    expect(ra!.feeSource).toBe("estimated");
    expect(ra!.fees.commission).toBe(800);
    expect(ra!.fees.processing).toBe(305 + 30); // 2.9% of 105.00 = 3.045 -> 3.05, + 0.30
    expect(rb!.fees.processing).toBe(58); // no fixed fee on 2nd line of same order
    expect(ledger.totals.feesEstimated).toBe(ra!.fees.total + rb!.fees.total);
  });

  it("can turn estimates off; flags missing fees", () => {
    let w = ws([line()]);
    w = updateSettings(w, { estimateMissingFees: false });
    const r = computeLedger(w).lines[0]!;
    expect(r.feeSource).toBe("none");
    expect(r.fees.total).toBe(0);
    expect(r.issues[0]?.code).toBe("fees_missing");
  });
});

describe("cancellations and refunds", () => {
  it("excludes cancelled lines from every total", () => {
    const ledger = computeLedger(ws([line({ status: "cancelled" }), line({ itemPrice: 5000, fileFees: { commission: 0, processing: 0, feeTax: null, other: 0, total: null } })]));
    expect(ledger.totals.gross).toBe(5000);
    expect(ledger.totals.cancelledLines).toBe(1);
    expect(ledger.totals.lines).toBe(2);
  });

  it("flags cancelled lines that still show fees", () => {
    const r = computeLedger(ws([line({ status: "cancelled", fileFees: { commission: 100, processing: null, feeTax: null, other: null, total: null } })])).lines[0]!;
    expect(r.issues[0]?.code).toBe("cancelled_with_fees");
    expect(r.fees.total).toBe(0);
  });

  it("full refund without an amount refunds the item price", () => {
    const r = computeLedger(ws([line({ status: "refunded", itemPrice: 4000, fileFees: { commission: 0, processing: 0, feeTax: null, other: null, total: null } })])).lines[0]!;
    expect(r.refund).toBe(4000);
    expect(r.netAfterFees).toBe(0);
  });

  it("negative split base gives consignor $0 and is flagged", () => {
    const l = line({ itemPrice: 1000, refund: 1000, status: "refunded", fileFees: { commission: 80, processing: 59, feeTax: null, other: null, total: null } });
    let w = ws([l]);
    w = addConsignor(w, { name: "Ana", tag: "AN", rule: { consignorBps: 7000, base: "after_fees" } });
    w = setOwner(w, [l.id], w.consignors[0]!.id);
    const r = computeLedger(w).lines[0]!;
    expect(r.consignorShare).toBe(0);
    expect(r.sellerProfit).toBe(-139); // seller absorbs the fees
    expect(r.issues.some((i) => i.code === "negative_split_base")).toBe(true);
  });

  it("refund larger than what the buyer paid is flagged", () => {
    const r = computeLedger(ws([line({ itemPrice: 1000, refund: 5000, status: "refunded", fileFees: { commission: 0, processing: 0, feeTax: null, other: null, total: null } })])).lines[0]!;
    expect(r.issues.some((i) => i.code === "refund_exceeds_sale")).toBe(true);
  });
});

describe("ownership and profit completeness", () => {
  it("auto-assigns by [TAG] in title or TAG- SKU prefix; override wins", () => {
    const a = line({ title: "2023 Prizm Wemby PSA 10 [JD]" });
    const b = line({ sku: "jd-0042" });
    const c = line({ title: "My own pack" });
    let w = ws([a, b, c]);
    w = addConsignor(w, { name: "Jordan", tag: "jd", rule: { consignorBps: 7000, base: "after_fees" } });
    const id = w.consignors[0]!.id;
    let ledger = computeLedger(w);
    expect(ledger.lines.map((r) => r.owner)).toEqual([id, id, "self"]);
    w = setOwner(w, [a.id], "self");
    ledger = computeLedger(w);
    expect(ledger.lines[0]!.owner).toBe("self");
    expect(ledger.lines[0]!.ownerSource).toBe("override");
  });

  it("profit is incomplete while own items lack cost, complete once costs exist", () => {
    const a = line({ fileFees: { commission: 800, processing: 320, feeTax: null, other: null, total: null } });
    let w = ws([a]);
    let t = computeLedger(w).totals;
    expect(t.profitComplete).toBe(false);
    expect(t.ownLinesMissingCost).toBe(1);
    w = setCost(w, [a.id], 4000);
    t = computeLedger(w).totals;
    expect(t.profitComplete).toBe(true);
    expect(t.estimatedProfit).toBe(10000 - 1120 - 4000);
  });

  it("consigned items never block profit completeness (no COGS)", () => {
    const a = line();
    let w = ws([a]);
    w = addConsignor(w, { name: "Ana", tag: "AN", rule: { consignorBps: 5000, base: "gross" } });
    w = setOwner(w, [a.id], w.consignors[0]!.id);
    expect(computeLedger(w).totals.profitComplete).toBe(true);
  });

  it("expenses reduce profit; show-tagged expenses appear per show", () => {
    const a = line({ show: "Show A", fileFees: { commission: 0, processing: 0, feeTax: null, other: null, total: null } });
    let w = setCost(ws([a]), [a.id], 0);
    w = addExpense(w, { label: "Bubble mailers", amount: 1500, show: "Show A" });
    w = addExpense(w, { label: "Ring light", amount: 2500, show: null });
    const l = computeLedger(w);
    expect(l.totals.estimatedProfit).toBe(10000 - 4000);
    expect(l.byShow[0]!.totals.expenses).toBe(1500);
  });
});

describe("payouts and balances", () => {
  it("balance = owed - paid; rejects invalid payouts", () => {
    const a = line({ fileFees: { commission: 0, processing: 0, feeTax: null, other: null, total: null } });
    let w = ws([a]);
    w = addConsignor(w, { name: "Ana", tag: "AN", rule: { consignorBps: 7000, base: "gross" } });
    const id = w.consignors[0]!.id;
    w = setOwner(w, [a.id], id);
    w = recordPayout(w, { consignorId: id, amount: 2000, date: "2026-11-15", note: "Zelle" });
    const c = computeLedger(w).consignors[0]!;
    expect(c.owed).toBe(7000);
    expect(c.paid).toBe(2000);
    expect(c.balance).toBe(5000);
    expect(() => recordPayout(w, { consignorId: id, amount: 0, date: "2026-11-15", note: "" })).toThrow();
    expect(() => recordPayout(w, { consignorId: "nope", amount: 10, date: "2026-11-15", note: "" })).toThrow();
    expect(() => recordPayout(w, { consignorId: id, amount: 10, date: "11/15/2026", note: "" })).toThrow();
  });
});

describe("reconciliation", () => {
  it("compares computed net with the file's net and flags mismatches", () => {
    const ok = line({ itemPrice: 10000, fileFees: { commission: 800, processing: 320, feeTax: null, other: null, total: null }, sourceNet: 8880 });
    const off = line({ itemPrice: 10000, fileFees: { commission: 800, processing: 320, feeTax: null, other: null, total: null }, sourceNet: 9380 });
    const imports = [{ id: "imp_1", fileName: "f.csv", importedAt: "", totalRows: 2, accepted: 2, adjustments: 0, duplicates: 0, rejected: 0, fileNet: 8880 + 9380, mapping: {} }];
    const rec = computeLedger(ws([ok, off], { imports })).reconciliation;
    expect(rec.available).toBe(true);
    expect(rec.linesCompared).toBe(2);
    expect(rec.mismatchedLines).toBe(1);
    expect(rec.difference).toBe(-500);
  });

  it("does not reconcile estimated fees", () => {
    const rec = computeLedger(ws([line({ sourceNet: 1 })])).reconciliation;
    expect(rec.available).toBe(false);
  });
});

describe("computeLine is pure", () => {
  it("does not mutate the input line", () => {
    const l = line();
    const copy = JSON.stringify(l);
    computeLine(l, createWorkspace(), true);
    expect(JSON.stringify(l)).toBe(copy);
  });
});
