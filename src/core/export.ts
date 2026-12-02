import { PRODUCT_NAME } from "./types";
import type { PDFFont, PDFPage } from "pdf-lib";
import { bpsToPercentString, centsToDecimalString, formatMoney } from "./money";
import type { ConsignorResult, Ledger, SettlementEntry, SplitBase } from "./types";
import type { StatementView } from "./settlement";

/* ---------------- CSV ---------------- */

/**
 * Escape one CSV cell. Cells starting with = + - @ TAB CR are prefixed with an apostrophe so
 * spreadsheets never evaluate them as formulas (CSV/formula injection, OWASP).
 * Numbers produced by the engine are passed as plain strings and are not prefixed.
 */
export function csvCell(value: string | number | null | undefined, opts: { numeric?: boolean } = {}): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (!opts.numeric && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\r\n]/.test(s) || s !== s.trim()) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(header: string[], rows: (string | { n: string })[][]): string {
  const lines = [header.map((h) => csvCell(h)).join(",")];
  for (const r of rows) lines.push(r.map((c) => (typeof c === "string" ? csvCell(c) : csvCell(c.n, { numeric: true }))).join(","));
  return lines.join("\r\n") + "\r\n";
}

const n = (cents: number) => ({ n: centsToDecimalString(cents) });

export function ledgerToCsv(ledger: Ledger, ownerName: (id: string) => string): string {
  const header = [
    "Order ID", "Date", "Show", "Item", "SKU", "Status", "Owner",
    "Sale price", "Refund", "Fees", "Fee source", "Net after fees",
    "Item cost", "Split base", "Consignor share", "Your profit",
  ];
  const rows = ledger.lines.map((r) => [
    r.line.orderId,
    r.line.date ?? "",
    r.line.show ?? "",
    r.line.title,
    r.line.sku ?? "",
    r.excluded ? "cancelled (excluded)" : r.line.status,
    ownerName(r.owner),
    n(r.gross),
    n(r.refund),
    n(r.fees.total),
    r.feeSource,
    n(r.netAfterFees),
    r.cost === null ? "" : n(r.cost),
    r.splitBase === null ? "" : n(r.splitBase),
    n(r.consignorShare),
    r.sellerProfit === null ? "cost missing" : n(r.sellerProfit),
  ]);
  // Summary rows so the export adds up to "You kept" (tips, adjustments and expenses aren't sale lines).
  const t = ledger.totals;
  const blank = (label: string, cents: number): (string | { n: string })[] => [label, "", "", "", "", "", "", "", "", "", "", "", "", "", "", n(cents)];
  rows.push(blank(t.profitComplete ? "SUM OF LINES (your profit column)" : "SUM OF LINES (items missing cost counted at $0)", ledger.lines.reduce((a, r) => a + (r.excluded ? 0 : r.sellerProfit ?? r.netAfterFees - r.consignorShare), 0)));
  if (t.tips) rows.push(blank("TIPS", t.tips));
  if (t.otherAdjustments) rows.push(blank("OTHER ADJUSTMENTS", t.otherAdjustments));
  if (t.unmatchedRefunds) rows.push(blank("REFUNDS NOT MATCHED TO A SALE", -t.unmatchedRefunds));
  if (t.expenses) rows.push(blank("EXPENSES", -t.expenses));
  rows.push(blank(t.profitComplete ? "YOU KEPT" : `YOU KEPT (INCOMPLETE: ${t.ownLinesMissingCost} items missing cost)`, t.estimatedProfit));
  return toCsv(header, rows);
}

/** The rule version a consigned line was priced with (falls back to the current rule for legacy data). */
function lineRule(cr: ConsignorResult, versionId: string | null): { consignorBps: number; base: SplitBase } {
  return cr.consignor.rules.find((v) => v.id === versionId) ?? cr.consignor.rule;
}

/** All-weeks LEDGER for one consignor (not a statement — statements are the closed weekly periods). */
export function statementToCsv(cr: ConsignorResult): string {
  const header = ["Order ID", "Date", "Show", "Item", "Status", "Sale price", "Refund", "Fees", "Item cost", "Split base", "Share %", "Owed"];
  const rows: (string | { n: string })[][] = [["LEDGER (ALL WEEKS)", "", "", "Not a statement: closed weekly statements are exported separately", "", "", "", "", "", "", "", ""]];
  rows.push(...cr.lines.map((r) => [
    r.line.orderId,
    r.line.date ?? "",
    r.line.show ?? "",
    r.line.title,
    r.excluded ? "cancelled" : r.line.status,
    n(r.gross),
    n(r.refund),
    n(r.fees.total),
    r.cost === null ? (lineRule(cr, r.ruleVersionId).base === "after_fees_and_costs" ? "cost missing" : "") : n(r.cost),
    n(r.splitBase ?? 0),
    bpsToPercentString(lineRule(cr, r.ruleVersionId).consignorBps),
    n(r.consignorShare),
  ]));
  for (const p of cr.payouts) rows.push(["PAYOUT", p.date, "", p.note || "Payout recorded", "", "", "", "", "", "", "", n(-p.amount)]);
  if (cr.linesMissingCost > 0) {
    rows.push(["NOT FINAL", "", "", `${cr.linesMissingCost} items have no cost yet; amounts below assume $0 cost and are an upper bound`, "", "", "", "", "", "", "", ""]);
  }
  if (cr.clawbacks > 0) rows.push(["LATE REFUNDS", "", "", "Already deducted from owed", "", "", "", "", "", "", "", n(-cr.clawbacks)]);
  rows.push(["BALANCE", "", "", cr.balance < 0 ? "Overpaid: deduct from next payout" : "Owed − paid", "", "", "", "", "", "", "", n(cr.balance)]);
  return toCsv(header, rows);
}

/* ---------------- PDF ---------------- */

export const BASE_LABELS: Record<SplitBase, string> = {
  gross: "Sale price minus refunds",
  after_fees: "Sale price minus refunds and platform fees",
  after_fees_and_costs: "Sale price minus refunds, platform fees and item costs",
};

/** pdf-lib standard fonts only encode WinAnsi; strip anything else so generation never throws. */
export function pdfSafe(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—−‑]/g, "-")
    .replace(/[\u00A0\u2007\u2009\u200A\u202F]/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/gu, "?");
}

export async function statementToPdf(
  cr: ConsignorResult,
  meta: { sellerName: string; generatedAt: string; periodLabel: string },
): Promise<Uint8Array> {
  // Loaded on demand so pdf-lib (~230 KB gz) never ships with the landing page (audit finding).
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`Ledger (all weeks) - ${cr.consignor.name}`));
  doc.setProducer(`${PRODUCT_NAME} prototype`);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.07, 0.09, 0.1);
  const muted = rgb(0.38, 0.42, 0.45);
  const accent = rgb(0.05, 0.45, 0.33);

  let page: PDFPage = doc.addPage([612, 792]);
  let y = 740;
  const left = 48;
  const right = 564;
  const text = (s: string, x: number, size = 10, f: PDFFont = font, color = ink) =>
    page.drawText(pdfSafe(s), { x, y, size, font: f, color });
  const textRight = (s: string, xr: number, size = 10, f: PDFFont = font, color = ink) => {
    const safe = pdfSafe(s);
    page.drawText(safe, { x: xr - f.widthOfTextAtSize(safe, size), y, size, font: f, color });
  };
  const fit = (s: string, max: number, size = 9) => {
    let t = pdfSafe(s);
    while (t.length > 1 && font.widthOfTextAtSize(t, size) > max) t = t.slice(0, -2);
    return t === pdfSafe(s) ? t : `${t}...`;
  };

  text(PRODUCT_NAME.toUpperCase(), left, 9, bold, accent);
  textRight(`Generated ${meta.generatedAt}`, right, 9, font, muted);
  y -= 28;
  text(`Ledger (all weeks) - not a statement`, left, 20, bold);
  y -= 22;
  const seller = meta.sellerName.trim();
  text(seller && !/^your (seller|shop)$/i.test(seller) ? `${cr.consignor.name}  -  from ${seller}` : cr.consignor.name, left, 12, font, muted);
  y -= 16;
  text(`Period: ${meta.periodLabel}`, left, 10, font, muted);
  y -= 30;

  const summary: [string, string][] = [
    ["Items sold", String(cr.itemsSold)],
    ...(() => {
      const used = new Set(cr.lines.map((r) => r.ruleVersionId));
      const versions = cr.consignor.rules.filter((v) => used.has(v.id));
      const list = versions.length ? versions : [{ ...cr.consignor.rule, effectiveFrom: FIRST_RULE_DAY }];
      return list.map((v): [string, string] => [
        list.length > 1 ? `Split ${effectiveLabel(v.effectiveFrom)}` : "Split rule",
        `${bpsToPercentString(v.consignorBps)} of: ${BASE_LABELS[v.base]}`,
      ]);
    })(),
    ["Total owed", formatMoney(cr.owed)],
    ...(cr.clawbacks > 0 ? ([["Late refunds", `-${formatMoney(cr.clawbacks)} (already taken off total owed)`]] as [string, string][]) : []),
    ["Already paid", formatMoney(cr.paid)],
    cr.balance < 0
      ? ["Overpaid", `${formatMoney(-cr.balance)} - to deduct from the next payout`]
      : ["Balance due", formatMoney(cr.balance)],
  ];
  if (cr.linesMissingCost > 0) {
    summary.unshift(["NOT FINAL", `${cr.linesMissingCost} items have no cost yet - amounts assume $0 cost (upper bound)`]);
  }
  for (const [k, v] of summary) {
    text(k, left, 10, font, muted);
    text(v, left + 110, 10, k === "Balance due" || k === "Overpaid" || k === "NOT FINAL" ? bold : font, k === "NOT FINAL" ? rgb(0.54, 0.35, 0) : ink);
    y -= 16;
  }
  y -= 14;

  const cols = [
    { label: "Date", x: left, w: 52 },
    { label: "Order ID", x: left + 54, w: 64 },
    { label: "Item", x: left + 122, w: 148 },
    { label: "Sale", x: left + 312, right: true },
    { label: "Refund", x: left + 362, right: true },
    { label: "Fees", x: left + 410, right: true },
    { label: "Base", x: left + 462, right: true },
    { label: "Owed", x: right, right: true },
  ];
  const header = () => {
    for (const c of cols) (c.right ? textRight(c.label, c.x, 8, bold, muted) : text(c.label, c.x, 8, bold, muted));
    y -= 6;
    page.drawLine({ start: { x: left, y }, end: { x: right, y }, thickness: 0.5, color: muted });
    y -= 13;
  };
  header();
  for (const r of cr.lines) {
    if (y < 72) {
      page = doc.addPage([612, 792]);
      y = 740;
      header();
    }
    const c = r.excluded ? muted : ink;
    text(r.line.date ?? "-", cols[0]!.x, 8.5, font, c);
    text(fit(r.line.orderId, cols[1]!.w!, 8.5), cols[1]!.x, 8.5, font, c);
    text(fit(r.excluded ? `${r.line.title} (cancelled)` : r.line.title, cols[2]!.w!, 8.5), cols[2]!.x, 8.5, font, c);
    textRight(formatMoney(r.gross), cols[3]!.x, 8.5, font, c);
    textRight(r.refund ? `-${formatMoney(r.refund)}` : "-", cols[4]!.x, 8.5, font, c);
    textRight(r.fees.total ? `-${formatMoney(r.fees.total)}` : "-", cols[5]!.x, 8.5, font, c);
    textRight(formatMoney(r.splitBase ?? 0), cols[6]!.x, 8.5, font, c);
    textRight(formatMoney(r.consignorShare), cols[7]!.x, 8.5, bold, c);
    y -= 14;
    if (r.clawback > 0) {
      text(`Late refund on order ${r.line.orderId}: -${formatMoney(r.clawback)} taken off this item's share`, cols[2]!.x, 7.5, bold, rgb(0.7, 0.15, 0.12));
      y -= 12;
    }
  }
  for (const p of cr.payouts) {
    if (y < 72) {
      page = doc.addPage([612, 792]);
      y = 740;
    }
    text(p.date, left, 8.5, font, accent);
    text(fit(`Payout recorded${p.note ? ` - ${p.note}` : ""}`, 300, 8.5), left + 122, 8.5, font, accent);
    textRight(`-${formatMoney(p.amount)}`, right, 8.5, bold, accent);
    y -= 14;
  }
  y -= 18;
  if (y < 90) {
    page = doc.addPage([612, 792]);
    y = 740;
  }
  const notes = [
    `Calculated by ${PRODUCT_NAME} from the seller's Whatnot sales report; each line is tied to its Whatnot Order ID. Amounts are`,
    `based on the data provided and the split rule above. Not accounting, tax or legal advice. ${PRODUCT_NAME} does not move money.`,
    `${PRODUCT_NAME} is an independent tool, not affiliated with, endorsed by or sponsored by Whatnot, Inc.`,
  ];
  for (const l of notes) {
    text(l, left, 7.5, font, muted);
    y -= 11;
  }
  return doc.save();
}

/* ---------------- period statements (settlement lifecycle) ---------------- */

/** Rule versions that apply from the very beginning are stored with a sentinel date; never print it. */
export const FIRST_RULE_DAY = "2000-01-01";
export function effectiveLabel(day: string): string {
  return day <= FIRST_RULE_DAY ? "from the first sale" : `from ${day}`;
}

const KIND_LABEL: Record<SettlementEntry["kind"], string> = {
  sale: "Sale",
  refund: "Refund",
  refund_reversal: "Refund reversed",
  correction: "Correction",
};

function ruleText(v: { consignorBps: number; base: SplitBase }): string {
  return `${bpsToPercentString(v.consignorBps)} of ${BASE_LABELS[v.base].toLowerCase()}`;
}

const BASE_SHORT: Record<SplitBase, string> = { gross: "of sale", after_fees: "after fees", after_fees_and_costs: "after costs" };

/** "Sale $197.00 − fees $22.35 − cost $120.00 = base $54.65" for sale entries. */
function breakdownText(e: SettlementEntry): string {
  const b = e.breakdown;
  if (e.kind !== "sale" || !b || e.splitBase === null) return "";
  const parts = [`Sale ${formatMoney(b.gross)}`];
  if (b.refund) parts.push(`refund ${formatMoney(b.refund)}`);
  if (e.base !== "gross") {
    if (b.fees) parts.push(`fees ${formatMoney(b.fees)}`);
    if (b.shipping) parts.push(`shipping ${formatMoney(b.shipping)}`);
  }
  if (e.base === "after_fees_and_costs") parts.push(b.cost === null ? "cost UNKNOWN (counted as $0, not final)" : `cost ${formatMoney(b.cost)}`);
  return `${parts.join(" - ")} = base ${formatMoney(e.splitBase)}`;
}

function statusText(v: StatementView): string {
  if (v.notFinal.length) return "NOT FINAL - needs review";
  return v.status === "DRAFT" ? "Draft (open)" : v.status.replace("_", " ");
}

export function statementViewToCsv(v: StatementView): string {
  const header = ["Type", "Date", "Order ID", "Ledger transaction ID", "Item", "Rule", "Split base", "Amount", "Note"];
  const rows: (string | { n: string })[][] = [];
  rows.push(["STATEMENT", "", "", "", `#${v.number} ${v.consignorName}`, "", "", "", statusText(v)]);
  rows.push(["PERIOD", v.periodStart ?? "", v.periodEnd ?? "", "", "", "", "", "", v.closedAt ? `Closed ${v.closedAt.slice(0, 10)}; never recalculated` : "Open draft"]);
  for (const reason of v.notFinal) rows.push(["NOT FINAL", "", "", "", reason, "", "", "", ""]);
  rows.push(["OPENING BALANCE", "", "", "", "", "", "", n(v.openingBalance), ""]);
  for (const e of v.entries) {
    rows.push([
      KIND_LABEL[e.kind],
      e.date ?? "",
      e.orderId ?? "",
      e.transactionId ?? "",
      e.title,
      e.consignorBps !== null && e.base ? ruleText({ consignorBps: e.consignorBps, base: e.base }) : "",
      e.splitBase === null ? "" : n(e.splitBase),
      n(e.amount),
      e.note || breakdownText(e),
    ]);
  }
  rows.push(["PERIOD TOTAL", "", "", "", "", "", "", n(v.periodAmount), ""]);
  for (const p of v.payouts) rows.push(["PAYMENT", p.date, "", "", p.note || "Payment recorded", "", "", n(-p.amount), ""]);
  rows.push(["CLOSING BALANCE", "", "", "", v.closingBalance < 0 ? "Overpaid: deduct from next payout" : "Owed to consignor", "", "", n(v.closingBalance), ""]);
  if (v.paidAfterClose) rows.push(["PAID AGAINST THIS STATEMENT", "", "", "", "", "", "", n(v.paidAfterClose), ""]);
  if (v.carriedTo) rows.push(["CARRIED FORWARD", "", "", "", `Unpaid ${formatMoney(Math.max(0, v.closingBalance - v.paidAfterClose))} carried into statement #${v.carriedTo}`, "", "", "", ""]);
  else if (v.closedAt && v.remaining > 0) rows.push(["STILL TO PAY", "", "", "", "", "", "", n(v.remaining), ""]);
  for (const r of v.ruleVersions) rows.push(["RULE VERSION", effectiveLabel(r.effectiveFrom), "", "", ruleText(r), "", "", "", r.note]);
  for (const a of v.acknowledgements) rows.push(["ACKNOWLEDGED", "", "", "", a, "", "", "", ""]);
  return toCsv(header, rows);
}

export async function statementViewToPdf(v: StatementView, meta: { sellerName: string; generatedAt: string }): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`Statement ${v.number} - ${v.consignorName}`));
  doc.setProducer(`${PRODUCT_NAME} prototype`);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.07, 0.09, 0.1);
  const muted = rgb(0.38, 0.42, 0.45);
  const warn = rgb(0.54, 0.35, 0);
  const left = 48;
  const right = 564;
  let page: PDFPage = doc.addPage([612, 792]);
  let y = 740;
  const ensure = (h: number) => {
    if (y - h < 60) {
      page = doc.addPage([612, 792]);
      y = 740;
    }
  };
  const text = (s: string, x: number, size = 9, f: PDFFont = font, color = ink) => page.drawText(pdfSafe(s), { x, y, size, font: f, color });
  const textRight = (s: string, xr: number, size = 9, f: PDFFont = font, color = ink) => {
    const t = pdfSafe(s);
    page.drawText(t, { x: xr - f.widthOfTextAtSize(t, size), y, size, font: f, color });
  };
  const fit = (s: string, max: number, size = 8.5) => {
    let t = pdfSafe(s);
    const full = t;
    while (t.length > 1 && font.widthOfTextAtSize(t, size) > max) t = t.slice(0, -2);
    return t === full ? t : `${t}...`;
  };

  text(`${PRODUCT_NAME}`, left, 10, bold, muted);
  textRight(`Generated ${meta.generatedAt}`, right, 8.5, font, muted);
  y -= 26;
  text(`Statement #${v.number} - ${v.consignorName}`, left, 18, bold);
  y -= 18;
  const seller = meta.sellerName.trim();
  text(`${v.periodStart ?? "-"} to ${v.periodEnd ?? "-"}${seller ? `  -  from ${seller}` : ""}`, left, 10.5, font, muted);
  y -= 15;
  text(`Status: ${statusText(v)}${v.closedAt ? ` - closed ${v.closedAt.slice(0, 10)}, never recalculated` : ""}`, left, 10, bold, v.notFinal.length ? warn : ink);
  y -= 18;
  if (v.notFinal.length) {
    text("NOT FINAL. These amounts depend on information that is missing:", left, 9, bold, warn);
    y -= 12;
    for (const r of v.notFinal.slice(0, 8)) {
      ensure(12);
      text(fit(`- ${r}`, 500, 8.5), left, 8.5, font, warn);
      y -= 11;
    }
    if (v.notFinal.length > 8) {
      text(`...and ${v.notFinal.length - 8} more`, left, 8.5, font, warn);
      y -= 11;
    }
    y -= 6;
  }
  for (const r of v.ruleVersions) {
    text(fit(`Rule ${effectiveLabel(r.effectiveFrom)}: ${ruleText(r)}${r.note ? ` (${r.note})` : ""}`, 516, 9), left, 9, font, muted);
    y -= 12;
  }
  y -= 8;
  const cols = { date: left, order: left + 56, item: left + 124, type: left + 290, rule: left + 352, base: left + 452, amount: right };
  const head = () => {
    text("Date", cols.date, 8, bold, muted);
    text("Order ID", cols.order, 8, bold, muted);
    text("Item", cols.item, 8, bold, muted);
    text("Type", cols.type, 8, bold, muted);
    text("Rule", cols.rule, 8, bold, muted);
    textRight("Base", cols.base, 8, bold, muted);
    textRight("Amount", cols.amount, 8, bold, muted);
    y -= 6;
    page.drawLine({ start: { x: left, y }, end: { x: right, y }, thickness: 0.5, color: muted });
    y -= 12;
  };
  text("Opening balance", left, 9.5, bold);
  textRight(formatMoney(v.openingBalance), right, 9.5, bold);
  y -= 18;
  head();
  for (const e of v.entries) {
    ensure(14);
    text(e.date ?? "-", cols.date, 8.5);
    text(fit(e.orderId ?? "-", 64), cols.order, 8.5);
    text(fit(e.title, 160), cols.item, 8.5);
    text(KIND_LABEL[e.kind], cols.type, 8.5, font, e.kind === "sale" ? ink : muted);
    text(e.consignorBps !== null && e.base ? fit(`${bpsToPercentString(e.consignorBps)} ${BASE_SHORT[e.base]}`, 58, 8) : "-", cols.rule, 8, font, muted);
    textRight(e.splitBase === null ? "-" : formatMoney(e.splitBase), cols.base, 8.5);
    textRight(formatMoney(e.amount), cols.amount, 8.5, bold, e.amount < 0 ? rgb(0.7, 0.15, 0.12) : ink);
    y -= 13;
    const detail = e.kind === "sale" ? breakdownText(e) : e.note;
    if (detail) {
      ensure(12);
      text(fit(detail, 440, 7.5), cols.item, 7.5, font, muted);
      y -= 11;
    }
  }
  ensure(60);
  y -= 6;
  const line = (k: string, val: number, strong = false) => {
    ensure(14);
    text(k, left + 300, 9.5, strong ? bold : font);
    textRight(formatMoney(val), right, 9.5, strong ? bold : font);
    y -= 14;
  };
  line("This period", v.periodAmount);
  for (const p of v.payouts) line(`Payment ${p.date}${p.note ? ` (${fit(p.note, 80)})` : ""}`, -p.amount);
  line(v.closingBalance < 0 ? "Overpaid (deduct from next payout)" : "Closing balance owed", v.closingBalance, true);
  if (v.paidAfterClose) line("Paid against this statement", v.paidAfterClose);
  if (v.carriedTo) {
    ensure(14);
    text(`Unpaid ${formatMoney(Math.max(0, v.closingBalance - v.paidAfterClose))} carried into statement #${v.carriedTo}.`, left + 300, 9, font, muted);
    y -= 14;
  } else if (v.closedAt && v.remaining > 0) line("Still to pay", v.remaining, true);
  for (const a of v.acknowledgements) {
    ensure(12);
    text(fit(`Acknowledged at close: ${a}`, 516, 8), left, 8, font, muted);
    y -= 11;
  }
  y -= 14;
  ensure(40);
  for (const l of [
    "Each line is tied to its Whatnot Order ID. Refunds use the split rule of the original sale. Closed statements are never",
    "recalculated: later changes appear as linked corrections on the next statement. Not accounting, tax or legal advice.",
    `${PRODUCT_NAME} does not move money. Independent tool, not affiliated with, endorsed by or sponsored by Whatnot, Inc.`,
  ]) {
    text(l, left, 7.5, font, muted);
    y -= 10;
  }
  return doc.save();
}
