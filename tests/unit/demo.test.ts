import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { buildDemoWorkspace } from "@/core/demo";
import { commitImport, previewImport, updateConsignor } from "@/core/workspace";
import { computeLedger } from "@/core/engine";

const fx = (n: string) => readFileSync(path.resolve(__dirname, "../../fixtures", n), "utf8");

describe("demo story", () => {
  it("full demo (weeks 46+47) shows Marcus's late-refund clawback and balance the landing promises", () => {
    const ws = buildDemoWorkspace(fx("synthetic-whatnot-weekly-orders-2026-w46.csv"), fx("synthetic-whatnot-weekly-orders-2026-w47.csv"));
    const l = computeLedger(ws);
    expect(l.consignors[0]!.clawbacks).toBe(3928);
    expect(l.consignors[0]!.balance).toBe(120981);
    expect(l.reconciliation.available).toBe(true);
    expect(l.reconciliation.difference).toBe(0);
    expect(ws.imports).toHaveLength(2);
  });

  it("week 46: Marcus fully paid (balance 0), Tasha owed, profit incomplete until costs entered", () => {
    const ws = buildDemoWorkspace(fx("synthetic-whatnot-weekly-orders-2026-w46.csv"));
    const l = computeLedger(ws);
    const [marcus, tasha] = l.consignors;
    expect(marcus!.balance).toBe(0);
    expect(marcus!.paid).toBeGreaterThan(0);
    expect(tasha!.balance).toBeGreaterThan(0);
    expect(l.totals.profitComplete).toBe(false);
    expect(l.reconciliation.difference).toBe(0);
  });

  it("week 47 late refund claws back from Marcus; split change recalculates exactly", () => {
    let ws = buildDemoWorkspace(fx("synthetic-whatnot-weekly-orders-2026-w46.csv"));
    const pv = previewImport("w47.csv", fx("synthetic-whatnot-weekly-orders-2026-w47.csv"));
    ws = commitImport(ws, pv, pv.detected.mapping).workspace;
    const l = computeLedger(ws);
    const marcus = l.consignors[0]!;
    const clawed = marcus.lines.find((r) => r.refundFromAdjustments > 0)!;
    expect(clawed.consignorShare).toBe(0);
    expect(clawed.clawback).toBeGreaterThan(0);
    expect(marcus.clawbacks).toBe(clawed.clawback);
    expect(clawed.line.orderId).toBe("SYN-41013");
    expect(marcus.clawbacks).toBe(3928); // matches the figure used in CONTENT_SCRIPTS.md
    // Balance = new week-47 shares - refunded share already paid out
    const newShares = marcus.lines.filter((r) => r.line.date! >= "2026-11-16").reduce((a, r) => a + r.consignorShare, 0);
    expect(marcus.balance).toBe(newShares - (marcus.paid - (marcus.owed - newShares)));

    const id = ws.consignors[1]!.id;
    const before = computeLedger(ws).consignors[1]!.owed;
    ws = updateConsignor(ws, id, { rule: { consignorBps: 8000, base: "gross" } });
    const after = computeLedger(ws).consignors[1]!;
    expect(after.owed).toBe(after.lines.filter((r) => !r.excluded).reduce((a, r) => a + Math.round(((r.gross - r.refund) * 8000) / 10000), 0));
    expect(after.owed).toBeGreaterThan(before);
  });
});
