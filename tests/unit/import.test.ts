import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { CsvInputError, parseCsvText } from "@/core/csv";
import { detectMapping, validateMapping } from "@/core/mapping";
import { parseDate, parseStatus } from "@/core/normalize";
import { commitImport, createWorkspace, MappingError, previewImport, removeImport } from "@/core/workspace";
import { computeLedger } from "@/core/engine";
import { csvCell, ledgerToCsv, pdfSafe, statementToCsv, statementToPdf } from "@/core/export";
import { workspaceSchema } from "@/core/schema";
import { addConsignor } from "@/core/workspace";

const CSV = `Order ID,Date,Show,Product Name,Sold Price,Shipping,Commission,Payment Processing Fee,Status,Buyer Username
A-1,11/02/2026,Sunday Breaks,Charizard ex [JD],$120.00,$5.00,$9.60,$3.92,Completed,someone
A-2,2026-11-02,Sunday Breaks,Booster box,$80.00,$0.00,$6.40,$2.62,Cancelled,someone2
A-3,11/09/2026,Tuesday Vintage,Levi's 501,$45.00,$7.00,$3.60,$1.81,Refunded,someone3
`;

describe("csv + mapping", () => {
  it("detects common headers and ignores unmapped (PII) columns", () => {
    const p = parseCsvText(CSV);
    const m = detectMapping(p.headers);
    expect(m.mapping.orderId).toBe("Order ID");
    expect(m.mapping.itemPrice).toBe("Sold Price");
    expect(m.mapping.processingFee).toBe("Payment Processing Fee");
    expect(m.ignoredHeaders).toContain("Buyer Username");
    expect(m.missingRequired).toEqual([]);
  });

  it("rejects empty, header-less or oversized input with readable errors", () => {
    expect(() => parseCsvText("")).toThrow(CsvInputError);
    expect(() => parseCsvText("just one column\nvalue")).toThrow(/headers/);
    expect(() => parseCsvText("a,b\n")).toThrow(/no data rows/);
    expect(() => parseCsvText("a,b\n" + "x".repeat(5 * 1024 * 1024))).toThrow(/5 MB/);
  });

  it("validateMapping catches missing required and reused columns", () => {
    const problems = validateMapping({ orderId: "Order ID", title: "Order ID" }, ["Order ID"]);
    expect(problems.join(" ")).toMatch(/Sale price is required/);
    expect(problems.join(" ")).toMatch(/mapped to both/);
  });

  it("parses dates and statuses", () => {
    expect(parseDate("11/02/2026")).toBe("2026-11-02");
    expect(parseDate("2026-11-02T18:00:00Z")).toBe("2026-11-02");
    expect(parseDate("02/30/2026")).toBeUndefined();
    expect(parseDate("yesterday")).toBeUndefined();
    expect(parseStatus("Partially Refunded")).toBe("partially_refunded");
    expect(parseStatus("CANCELED")).toBe("cancelled");
    expect(parseStatus("Delivered")).toBe("completed");
    expect(parseStatus("on the moon")).toBe("unknown");
  });
});

describe("import pipeline", () => {
  it("imports, then skips every row on re-import (no double counting)", () => {
    const pv = previewImport("nov.csv", CSV);
    const first = commitImport(createWorkspace(), pv, pv.detected.mapping);
    expect(first.batch.accepted).toBe(3);
    const second = commitImport(first.workspace, pv, pv.detected.mapping);
    expect(second.batch.accepted).toBe(0);
    expect(second.batch.duplicates).toBe(3);
    expect(second.workspace.lines).toHaveLength(3);
    const ledger = computeLedger(second.workspace);
    expect(ledger.totals.gross).toBe(12000 + 4500);
  });

  it("rejects invalid rows with row-numbered messages and keeps the rest", () => {
    const bad = `Order ID,Sold Price,Status\nB-1,$10.00,Completed\n,$5.00,Completed\nB-3,ten dollars,Completed\nB-4,-$2.00,Completed\n`;
    const pv = previewImport("bad.csv", bad);
    const out = commitImport(createWorkspace(), pv, pv.detected.mapping);
    expect(out.batch.accepted).toBe(1);
    expect(out.batch.rejected).toBe(3);
    const msgs = out.issues.map((i) => i.message).join("\n");
    expect(msgs).toMatch(/Row 2: Order ID is empty/);
    expect(msgs).toMatch(/Row 3: "ten dollars"/);
    expect(msgs).toMatch(/Row 4: Sale price is negative/);
  });

  it("keeps legit repeated items in one order but warns about identical rows", () => {
    const dup = `Order ID,Product Name,Sold Price\nC-1,Pack,$5.00\nC-1,Pack,$5.00\n`;
    const pv = previewImport("dup.csv", dup);
    const out = commitImport(createWorkspace(), pv, pv.detected.mapping);
    expect(out.batch.accepted).toBe(2);
    expect(out.issues.some((i) => i.code === "identical_row_in_file")).toBe(true);
  });

  it("refuses a mapping without required fields", () => {
    const pv = previewImport("x.csv", CSV);
    expect(() => commitImport(createWorkspace(), pv, { orderId: "Order ID" })).toThrow(MappingError);
  });

  it("removeImport drops its lines", () => {
    const pv = previewImport("nov.csv", CSV);
    const { workspace, batch } = commitImport(createWorkspace(), pv, pv.detected.mapping);
    expect(removeImport(workspace, batch.id).lines).toHaveLength(0);
  });
});

describe("synthetic fixtures (Whatnot weekly-report shape)", () => {
  const dir = path.resolve(__dirname, "../../fixtures");
  const load = (name: string) => readFileSync(path.join(dir, name), "utf8");

  it("weekly report maps the documented/reported columns and drops buyer PII", () => {
    const pv = previewImport("w46.csv", load("synthetic-whatnot-weekly-orders-2026-w46.csv"));
    const m = pv.detected.mapping;
    expect(m.itemPrice).toBe("POST_COUPON_PRICE");
    expect(m.sourceNet).toBe("TRANSACTION_AMOUNT");
    expect(m.type).toBe("TRANSACTION_TYPE");
    expect(m.sellerShipping).toBe("SHIPPING_FEE");
    expect(m.commissionTax).toBe("TAX_ON_COMMISSION_FEE");
    expect(m.cost).toBe("COST_OF_GOODS");
    expect(m.show).toBe("LIVESTREAM_TITLE");
    expect(pv.detected.ignoredHeaders).toEqual(expect.arrayContaining(["BUYER_NAME", "BUYER_STATE"]));
  });

  it("week 46 imports cleanly and ties out to the file's own net to the cent", () => {
    const pv = previewImport("w46.csv", load("synthetic-whatnot-weekly-orders-2026-w46.csv"));
    const out = commitImport(createWorkspace(), pv, pv.detected.mapping);
    expect(out.batch.rejected).toBe(0);
    expect(out.batch.accepted).toBe(40);
    expect(out.batch.adjustments).toBe(3); // 2 tips + 1 partial refund
    const ledger = computeLedger(out.workspace);
    expect(ledger.reconciliation.available).toBe(true);
    expect(ledger.reconciliation.mismatchedLines).toBe(0);
    expect(ledger.reconciliation.difference).toBe(0);
    expect(ledger.totals.tips).toBeGreaterThan(0);
    expect(ledger.feeSourceSummary.estimated).toBe(0);
    expect(workspaceSchema.safeParse(JSON.parse(JSON.stringify(out.workspace))).success).toBe(true);
  });

  it("a refund in week 47 attaches to the consigned sale from week 46 and claws back the consignor share", () => {
    const pv46 = previewImport("w46.csv", load("synthetic-whatnot-weekly-orders-2026-w46.csv"));
    let ws = commitImport(createWorkspace(), pv46, pv46.detected.mapping).workspace;
    ws = addConsignor(ws, { name: "Marcus R.", tag: "MR", rule: { consignorBps: 7000, base: "after_fees" } });
    const before = computeLedger(ws).consignors[0]!;
    expect(before.owed).toBeGreaterThan(0);
    const pv47 = previewImport("w47.csv", load("synthetic-whatnot-weekly-orders-2026-w47.csv"));
    ws = commitImport(ws, pv47, pv47.detected.mapping).workspace;
    const ledger = computeLedger(ws);
    const after = ledger.consignors[0]!;
    const refunded = after.lines.find((r) => r.refundFromAdjustments > 0)!;
    expect(refunded).toBeDefined();
    expect(refunded.consignorShare).toBe(0);
    expect(ledger.adjustments.filter((a) => a.adjustment.kind === "refund").every((a) => a.matchedLineId)).toBe(true);
    expect(ledger.reconciliation.difference).toBe(0);
  });

  it("re-importing the same weekly file adds nothing", () => {
    const pv = previewImport("w46.csv", load("synthetic-whatnot-weekly-orders-2026-w46.csv"));
    const first = commitImport(createWorkspace(), pv, pv.detected.mapping);
    const again = commitImport(first.workspace, pv, pv.detected.mapping);
    expect(again.batch.accepted + again.batch.adjustments).toBe(0);
    expect(again.batch.duplicates).toBe(43);
  });

  it("spreadsheet-style file gets labelled fee estimates; cancelled row excluded", () => {
    const pv = previewImport("sheet.csv", load("synthetic-seller-spreadsheet.csv"));
    const out = commitImport(createWorkspace(), pv, pv.detected.mapping);
    const ledger = computeLedger(out.workspace);
    expect(ledger.feeSourceSummary.estimated).toBeGreaterThan(0);
    expect(ledger.totals.cancelledLines).toBe(1);
    expect(ledger.reconciliation.available).toBe(false);
  });

  it("broken fixture: rejects bad rows with readable messages", () => {
    const pv = previewImport("broken.csv", load("synthetic-broken-rows.csv"));
    const out = commitImport(createWorkspace(), pv, pv.detected.mapping);
    expect(out.batch.rejected).toBe(3);
    expect(out.issues.some((i) => i.code === "invalid_date")).toBe(true);
    expect(out.issues.some((i) => i.code === "unknown_status")).toBe(true);
    expect(out.issues.some((i) => i.code === "identical_row_in_file")).toBe(true);
  });
});

describe("exports", () => {
  it("neutralises spreadsheet formulas but not engine numbers", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell("-5.00", { numeric: true })).toBe("-5.00");
    expect(csvCell("a,b")).toBe(`"a,b"`);
  });

  it("ledger + statement CSV and PDF generate", async () => {
    const pv = previewImport("nov.csv", CSV);
    let { workspace } = commitImport(createWorkspace(), pv, pv.detected.mapping);
    workspace = addConsignor(workspace, { name: "Jordan =evil", tag: "JD", rule: { consignorBps: 6000, base: "after_fees" } });
    const ledger = computeLedger(workspace);
    const csv = ledgerToCsv(ledger, (id) => (id === "self" ? "You" : "Jordan"));
    expect(csv.split("\r\n")[0]).toMatch(/^Order ID,Date/);
    const cr = ledger.consignors[0]!;
    expect(cr.itemsSold).toBe(1);
    expect(statementToCsv(cr)).toMatch(/BALANCE/);
    const pdf = await statementToPdf(cr, { sellerName: "Test Seller 🃏", generatedAt: "2026-11-30", periodLabel: "Nov 2026" });
    expect(Buffer.from(pdf.slice(0, 5)).toString()).toBe("%PDF-");
    expect(pdfSafe("Wemby — “PSA” 🃏")).toBe(`Wemby - "PSA" ?`);
  });
});
