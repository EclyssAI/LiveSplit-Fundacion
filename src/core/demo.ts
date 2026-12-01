/**
 * Builds the demo workspace from the SYNTHETIC week-46 fixture so the first screen already
 * tells a story: two consignors, one already paid, some own items missing costs, one expense.
 * Loading the week-47 fixture afterwards demonstrates a late refund clawing back a consignor share.
 */
import { addConsignor, addExpense, closeConsignorStatement, commitImport, createWorkspace, previewImport, recordPayout } from "./workspace";
import type { Workspace } from "./types";

export const DEMO_FILES = {
  week46: { name: "synthetic-whatnot-weekly-orders-2026-w46.csv", url: "/samples/synthetic-whatnot-weekly-orders-2026-w46.csv" },
  week47: { name: "synthetic-whatnot-weekly-orders-2026-w47.csv", url: "/samples/synthetic-whatnot-weekly-orders-2026-w47.csv" },
  spreadsheet: { name: "synthetic-seller-spreadsheet.csv", url: "/samples/synthetic-seller-spreadsheet.csv" },
  broken: { name: "synthetic-broken-rows.csv", url: "/samples/synthetic-broken-rows.csv" },
} as const;

/**
 * Demo story: week 46 imported, consignors set up, Marcus paid what he was owed for week 46;
 * then (when given) week 47 imported — it contains new sales AND a late refund for a consigned
 * week-46 sale, so the statement shows the clawback the landing page promises.
 */
export function buildDemoWorkspace(week46Csv: string, week47Csv?: string): Workspace {
  const pv = previewImport(DEMO_FILES.week46.name, week46Csv);
  let ws = commitImport(createWorkspace(), pv, pv.detected.mapping).workspace;
  ws = addConsignor(ws, { name: "Marcus R. (sample)", tag: "MR", rule: { consignorBps: 7000, base: "after_fees" } });
  ws = addConsignor(ws, { name: "Tasha K. (sample)", tag: "TK", rule: { consignorBps: 6000, base: "gross" } });
  ws = addExpense(ws, { label: "Toploaders, sleeves & mailers", amount: 1840, show: null });
  // Weekly loop, week 46: Marcus's statement #1 (Nov 9–15) is CLOSED and PAID in full, so the
  // late refund in week 47 shows up on statement #2 instead of changing a paid week.
  const marcus = ws.consignors[0]!;
  ws = closeConsignorStatement(ws, marcus.id, "2026-11-15", { now: "2026-11-16T09:00:00.000Z" });
  const s1 = (ws.settlements ?? []).find((s) => s.consignorId === marcus.id)!;
  if (s1.closingBalance > 0) {
    ws = recordPayout(ws, { consignorId: marcus.id, amount: s1.closingBalance, date: "2026-11-16", note: "Zelle (sample)", settlementId: s1.id });
  }
  if (week47Csv) {
    const pv47 = previewImport(DEMO_FILES.week47.name, week47Csv);
    ws = commitImport(ws, pv47, pv47.detected.mapping).workspace;
  }
  return ws;
}
