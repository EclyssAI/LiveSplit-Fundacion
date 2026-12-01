/** Regression tests for findings in docs/audit/FINANCIAL_AUDIT.md (independent audit, 2026-11-30). */
import { describe, expect, it } from "vitest";
import { computeLedger } from "@/core/engine";
import { parseMoney } from "@/core/money";
import { parseRowKind, parseStatus } from "@/core/normalize";
import { addConsignor, commitImport, createWorkspace, previewImport, setCost, setOwner } from "@/core/workspace";
import type { Workspace } from "@/core/types";

const HEAD = "TRANSACTION_TYPE,ORDER_ID,LISTING_TITLE,POST_COUPON_PRICE,COMMISSION_FEE,PAYMENT_PROCESSING_FEE,TRANSACTION_AMOUNT,COST_OF_GOODS";
function load(csv: string, ws: Workspace = createWorkspace()) {
  const pv = previewImport("t.csv", csv);
  return commitImport(ws, pv, pv.detected.mapping);
}

describe("M1 — 'ties out' can no longer be shown falsely", () => {
  it("a rejected row keeps its net on the file side → difference, not a tie", () => {
    const { workspace } = load(`${HEAD}\nORDER_EARNINGS,B1,Card,10.00,0.80,0.30,8.90,TBD\nORDER_EARNINGS,B2,Card,20.00,1.60,0.60,17.80,\n`);
    const rec = computeLedger(workspace).reconciliation;
    expect(rec.fileTotal).toBe(2670);
    expect(rec.computedTotal).toBe(1780);
    expect(rec.difference).toBe(-890);
  });

  it("a positive refund row (reversal / appeal) cancels the refund on its order, sign kept as written", () => {
    const csv = `${HEAD}\nORDER_EARNINGS,C1,Card,20.00,1.60,0.60,17.80,\nORDER_REFUND,C1,Card,20.00,0,0,-5.00,\nAPPEALED_ORDER_REFUND,C1,Card,20.00,0,0,5.00,\n`;
    const { workspace } = load(csv);
    const l = computeLedger(workspace);
    expect(l.reconciliation.fileTotal).toBe(1780);
    expect(l.reconciliation.difference).toBe(0);
    expect(l.lines[0]!.refund).toBe(0);
    expect(l.totals.otherAdjustments).toBe(0);
  });

  it("re-importing a file doesn't double the file side", () => {
    const csv = `${HEAD}\nORDER_EARNINGS,D1,Card,20.00,1.60,0.60,17.80,\n`;
    const first = load(csv);
    const second = load(csv, first.workspace);
    expect(computeLedger(second.workspace).reconciliation.difference).toBe(0);
  });
});

describe("M2 — gross-base consignors aren't paid on fully refunded items", () => {
  it("refund row = seller debit that wipes the sale → buyer refund = full price → share 0", () => {
    const csv = `${HEAD}\nORDER_EARNINGS,E1,Pack [TK],64.00,5.12,2.77,56.11,\nORDER_REFUND,E1,Pack [TK],64.00,0,0,-58.57,\n`;
    let { workspace } = load(csv);
    workspace = addConsignor(workspace, { name: "Tasha", tag: "TK", rule: { consignorBps: 6000, base: "gross" } });
    const r = computeLedger(workspace).lines[0]!;
    expect(r.splitBase).toBe(0);
    expect(r.consignorShare).toBe(0);
    expect(r.clawback).toBe(3840); // 60% of 64.00 removed
  });

  it("a smaller refund row is a partial refund of that amount", () => {
    const csv = `${HEAD}\nORDER_EARNINGS,E2,Pack [TK],64.00,5.12,2.77,56.11,\nORDER_REFUND,E2,Pack [TK],64.00,0,0,-10.00,\n`;
    let { workspace } = load(csv);
    workspace = addConsignor(workspace, { name: "Tasha", tag: "TK", rule: { consignorBps: 6000, base: "gross" } });
    expect(computeLedger(workspace).lines[0]!.splitBase).toBe(5400);
  });
});

describe("M3 — ambiguous comma money is rejected, not misread", () => {
  it.each(["12,50", "1.234,56", "1,2,3", "--5", "1e5"])("%s is invalid", (v) => expect(parseMoney(v)).toBeUndefined());
  it("US thousands separators still work", () => expect(parseMoney("$12,345.67")).toBe(1234567));
  it("a row with 12,50 is rejected with a readable message", () => {
    const out = load(`Order ID,Sold Price\nX1,"12,50"\n`);
    expect(out.batch.rejected).toBe(1);
    expect(out.issues[0]!.message).toMatch(/"12,50"/);
  });
});

describe("M4 — unknown cost under 'after fees and costs' is incomplete, never silently $0", () => {
  it("flags missing cost, marks profit incomplete, and settles once cost is entered", () => {
    const csv = `${HEAD}\nORDER_EARNINGS,F1,Card [JD],100.00,9.00,0,91.00,\n`;
    let { workspace } = load(csv);
    workspace = addConsignor(workspace, { name: "Jordan", tag: "JD", rule: { consignorBps: 6000, base: "after_fees_and_costs" } });
    let l = computeLedger(workspace);
    expect(l.lines[0]!.consignorShare).toBe(5460);
    expect(l.lines[0]!.issues.some((i) => i.code === "missing_cost" && i.severity === "warning")).toBe(true);
    expect(l.totals.profitComplete).toBe(false);
    expect(l.totals.estimatedProfit).toBe(9100 - 5460);
    workspace = setCost(workspace, [l.lines[0]!.line.id], 500);
    l = computeLedger(workspace);
    expect(l.lines[0]!.consignorShare).toBe(5160);
    expect(l.totals.profitComplete).toBe(true);
  });
});

describe("minor findings", () => {
  it("negated statuses", () => {
    expect(parseStatus("Refund denied")).toBe("completed");
    expect(parseStatus("Refund declined")).toBe("completed");
    expect(parseStatus("Unpaid")).toBe("unknown");
    expect(parseStatus("Not shipped")).toBe("unknown");
  });
  it("tip detection doesn't catch MULTIPLE or STRIPE_TIP_FEE", () => {
    expect(parseRowKind("TIPS")).toBe("tip");
    expect(parseRowKind("TIP")).toBe("tip");
    expect(parseRowKind("MULTIPLE")).toBe("other");
    expect(parseRowKind("STRIPE_TIP_FEE")).toBe("other");
  });
  it("refund row on a cancelled order isn't deducted again", () => {
    const { workspace } = load(`Order ID,Sold Price,Status,Transaction Type,Refund Amount\nG1,50.00,Cancelled,ORDER_EARNINGS,\nG1,,,ORDER_REFUND,50.00\n`);
    const l = computeLedger(workspace);
    expect(l.totals.unmatchedRefunds).toBe(0);
    expect(l.issues.some((i) => i.code === "refund_on_cancelled")).toBe(true);
  });
  it("only some fee columns present → warning", () => {
    const { workspace } = load(`Order ID,Sold Price,Commission\nH1,25.00,2.00\n`);
    expect(computeLedger(workspace).issues.some((i) => i.code === "fees_partial")).toBe(true);
  });
  it("oversized refund row still warns", () => {
    const { workspace } = load(`${HEAD}\nORDER_EARNINGS,I1,Card,10.00,0.80,0.59,8.61,\nORDER_REFUND,I1,Card,10.00,0,0,-500.00,\n`);
    expect(computeLedger(workspace).issues.some((i) => i.code === "refund_exceeds_sale")).toBe(true);
  });
  it("setOwner on consigned line still allowed", () => {
    const { workspace } = load(`Order ID,Sold Price\nJ1,10.00\n`);
    let w = addConsignor(workspace, { name: "Z", tag: "Z", rule: { consignorBps: 5000, base: "gross" } });
    w = setOwner(w, [w.lines[0]!.id], w.consignors[0]!.id);
    expect(computeLedger(w).lines[0]!.owner).toBe(w.consignors[0]!.id);
  });
});

describe("functional audit T-M1 + UX support", () => {
  it("re-importing the same file with a different mapping adds nothing", async () => {
    const { readFileSync } = await import("node:fs");
    const path = await import("node:path");
    const text = readFileSync(path.resolve(__dirname, "../../fixtures/synthetic-whatnot-weekly-orders-2026-w46.csv"), "utf8");
    const pv = previewImport("w46.csv", text);
    const first = commitImport(createWorkspace(), pv, pv.detected.mapping);
    const remapped = { ...pv.detected.mapping, itemPrice: "Original Item Price" };
    const again = commitImport(first.workspace, pv, remapped);
    expect(again.batch.accepted + again.batch.adjustments).toBe(0);
    expect(again.batch.duplicates).toBe(43);
  });

  it("suggests consignor tags found in titles that no consignor uses", async () => {
    const { suggestConsignorTags } = await import("@/core/workspace");
    let { workspace } = load(`Order ID,Item,Sold Price\nK1,Card [MR],5.00\nK2,Card [mr],5.00\nK3,Slab [TK],5.00\nK4,Pack,5.00\n`);
    expect(suggestConsignorTags(workspace)).toEqual([{ tag: "MR", lines: 2 }, { tag: "TK", lines: 1 }]);
    workspace = addConsignor(workspace, { name: "M", tag: "MR", rule: { consignorBps: 5000, base: "gross" } });
    expect(suggestConsignorTags(workspace)).toEqual([{ tag: "TK", lines: 1 }]);
  });

  it("ledger CSV ends with a YOU KEPT row equal to the overview", async () => {
    const { ledgerToCsv } = await import("@/core/export");
    const { centsToDecimalString } = await import("@/core/money");
    const { readFileSync } = await import("node:fs");
    const path = await import("node:path");
    const { buildDemoWorkspace } = await import("@/core/demo");
    const fx = (n: string) => readFileSync(path.resolve(__dirname, "../../fixtures", n), "utf8");
    const ws = buildDemoWorkspace(fx("synthetic-whatnot-weekly-orders-2026-w46.csv"), fx("synthetic-whatnot-weekly-orders-2026-w47.csv"));
    const l = computeLedger(ws);
    const rows = ledgerToCsv(l, () => "x").trim().split("\r\n");
    expect(rows.at(-1)!.endsWith(`,${centsToDecimalString(l.totals.estimatedProfit)}`)).toBe(true);
    expect(rows.at(-1)!.startsWith("YOU KEPT")).toBe(true);
  });
});

describe("re-audit N1 — statements flag owed amounts that depend on missing costs", () => {
  it("linesMissingCost > 0 and exports say NOT FINAL until costs are entered", async () => {
    const { statementToCsv } = await import("@/core/export");
    const csv = `${HEAD}\nORDER_EARNINGS,L1,Card [JD],100.00,9.00,0,91.00,\n`;
    let { workspace } = load(csv);
    workspace = addConsignor(workspace, { name: "Jordan", tag: "JD", rule: { consignorBps: 6000, base: "after_fees_and_costs" } });
    let cr = computeLedger(workspace).consignors[0]!;
    expect(cr.linesMissingCost).toBe(1);
    expect(statementToCsv(cr)).toMatch(/NOT FINAL/);
    expect(statementToCsv(cr)).toMatch(/cost missing/);
    workspace = setCost(workspace, [workspace.lines[0]!.id], 500);
    cr = computeLedger(workspace).consignors[0]!;
    expect(cr.linesMissingCost).toBe(0);
    expect(statementToCsv(cr)).not.toMatch(/NOT FINAL/);
  });
});
