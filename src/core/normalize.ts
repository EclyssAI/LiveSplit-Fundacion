import { PRODUCT_NAME } from "./types";
import { parseMoney, type Cents } from "./money";
import { FIELD_LABELS } from "./mapping";
import type { Adjustment, AdjustmentKind, CanonicalField, ColumnMapping, Issue, LineStatus, SaleLine } from "./types";

export interface NormalizeInput {
  rows: Record<string, string>[];
  mapping: ColumnMapping;
  importId: string;
  /** ids of lines and adjustments already in the workspace (cross-import duplicate detection) */
  existingIds: ReadonlySet<string>;
}

export interface NormalizeOutput {
  lines: SaleLine[];
  adjustments: Adjustment[];
  issues: Issue[];
  stats: {
    totalRows: number;
    accepted: number;
    adjustments: number;
    duplicates: number;
    rejected: number;
    fileNet: Cents | null;
    segregated: { currency: string; rows: number; net: Cents | null }[];
  };
}

const STATUS_WORDS: [RegExp, LineStatus][] = [
  [/partial/i, "partially_refunded"],
  [/refund/i, "refunded"],
  [/cancel|void|declin|fail/i, "cancelled"],
  [/complet|deliver|ship|paid|fulfil|success|sold|transit|label/i, "completed"],
];

export function parseStatus(raw: string | null): LineStatus {
  if (!raw) return "completed";
  // Negations first: "Refund denied" is still a completed sale; "Unpaid"/"Not shipped" are unknown.
  if (/refund/i.test(raw) && /(denied|declined|rejected|requested|pending)/i.test(raw)) return "completed";
  if (/\b(un|not[\s_-]?)(paid|shipped|delivered|fulfilled|completed)\b/i.test(raw)) return "unknown";
  for (const [re, status] of STATUS_WORDS) if (re.test(raw)) return status;
  return "unknown";
}

/**
 * Row kind from a transaction-type cell. Official values (docs/WHATNOT_DATA_CONTRACT.md):
 * Weekly report "Order Earnings", "Order Refund", "Tips", "Shipping Charge"; Seller API ORDER_EARNINGS,
 * ORDER_REFUND, ORDER_REFUND_SHIPPING_COSTS, APPEALED_ORDER_REFUND, APPEALED_ORDER_REFUND_SHIPPING_COSTS,
 * SHIPPING_CHARGE, CARRIER_ADJUSTMENT, CARRIER_ADJUSTMENT_REFUND, TIP.
 * Shipping-related refunds/appeals and carrier adjustments are shipping costs (seller-level, never an
 * item refund), so they are classified before generic refunds.
 */
export function parseRowKind(raw: string | null): "sale" | AdjustmentKind {
  if (!raw) return "sale";
  if (/shipping|carrier|label/i.test(raw) && !/earning/i.test(raw)) return "other";
  // Refunds, refund reversals and appealed refunds all attach to their order; the sign of the
  // amount (as written in the file) says which way the money moved.
  if (/refund|appeal|chargeback/i.test(raw)) return "refund";
  if (/(^|[_\s-])tips?([_\s-]|$)/i.test(raw) && !/fee/i.test(raw)) return "tip";
  if (/earning|sale|^order$|purchase|sold/i.test(raw)) return "sale";
  return "other";
}

/** Accepts ISO dates/datetimes and US MM/DD/YYYY (optionally with time). Returns YYYY-MM-DD. */
export function parseDate(raw: string | null): string | null | undefined {
  if (!raw) return null;
  const s = raw.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return validYmd(Number(m[1]), Number(m[2]), Number(m[3]));
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/.exec(s);
  if (m) {
    const y = m[3]!.length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return validYmd(y, Number(m[1]), Number(m[2]));
  }
  return undefined;
}

function validYmd(y: number, mo: number, d: number): string | undefined {
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return undefined;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1) return undefined;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** 53-bit FNV-1a style hash, deterministic in browser and Node. */
export function hashString(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ c, 0x5bd1e995);
  }
  const hi = (h2 >>> 0) & 0x1fffff;
  return (hi * 0x100000000 + (h1 >>> 0)).toString(36);
}

export function normalizeRows(input: NormalizeInput): NormalizeOutput {
  const { rows, mapping, importId, existingIds } = input;
  const issues: Issue[] = [];
  const lines: SaleLine[] = [];
  const adjustments: Adjustment[] = [];
  const occurrences = new Map<string, number>();
  const rawSeen = new Map<string, number>();
  const rawOccurrences = new Map<string, number>();
  let duplicates = 0;
  let rejected = 0;
  const duplicateRows = new Set<number>();
  const segregatedRows = new Set<number>();
  const segregated = new Map<string, { rows: number; net: Cents | null }>();
  const seenTxIds = new Map<string, number>();

  const cell = (row: Record<string, string>, field: CanonicalField): string | null => {
    const header = mapping[field];
    if (!header) return null;
    const v = row[header];
    return v === undefined || v === "" ? null : v;
  };

  const fingerprint = (parts: (string | number | null)[]) => {
    const key = parts.map((p) => (p === null ? "" : String(p))).join("|");
    const n = (occurrences.get(key) ?? 0) + 1;
    occurrences.set(key, n);
    return hashString(`${key}#${n}`);
  };

  rows.forEach((row, index) => {
    const rowNo = index + 1;
    const rowIssues: Issue[] = [];
    const err = (code: Issue["code"], field: CanonicalField | undefined, message: string) =>
      rowIssues.push({ code, severity: "error", row: rowNo, ...(field ? { field } : {}), message });

    const money = (field: CanonicalField, opts: { magnitude?: boolean } = {}): Cents | null => {
      const raw = cell(row, field);
      const v = parseMoney(raw);
      if (v === undefined) {
        err("invalid_money", field, `Row ${rowNo}: "${raw}" in ${FIELD_LABELS[field]} is not a valid amount.`);
        return null;
      }
      if (v === null) return null;
      return opts.magnitude ? Math.abs(v) : v;
    };

    // Currency: only USD is summed. Other currencies are segregated (counted, never added).
    const currency = (cell(row, "currency") ?? "USD").trim().toUpperCase();
    if (currency !== "USD") {
      const netRaw = parseMoney(cell(row, "sourceNet"));
      const seg = segregated.get(currency) ?? { rows: 0, net: 0 };
      seg.rows++;
      seg.net = typeof netRaw === "number" && seg.net !== null ? seg.net + netRaw : null;
      segregated.set(currency, seg);
      segregatedRows.add(rowNo);
      return;
    }

    const rawType = cell(row, "type");
    const kind = parseRowKind(rawType);
    const orderId = cell(row, "orderId");
    const transactionId = cell(row, "transactionId");
    if (transactionId) {
      const prev = seenTxIds.get(transactionId);
      if (prev !== undefined) {
        duplicates++;
        duplicateRows.add(rowNo);
        issues.push({
          code: "duplicate_transaction_id",
          severity: "warning",
          row: rowNo,
          message: `Row ${rowNo} repeats ledger transaction ${transactionId} from row ${prev}. Skipped so it isn't counted twice.`,
        });
        return;
      }
      seenTxIds.set(transactionId, rowNo);
    }
    const placedRaw = cell(row, "placedDate");
    const placedDate = parseDate(placedRaw);
    if (placedDate === undefined) {
      rowIssues.push({
        code: "invalid_date",
        severity: "warning",
        row: rowNo,
        field: "placedDate",
        message: `Row ${rowNo}: couldn't read the order date "${placedRaw}". The split rule will be chosen by the transaction date.`,
      });
    }
    const dateRaw = cell(row, "date");
    const date = parseDate(dateRaw);
    if (date === undefined) {
      rowIssues.push({
        code: "invalid_date",
        severity: "warning",
        row: rowNo,
        field: "date",
        message: `Row ${rowNo}: couldn't read the date "${dateRaw}". Kept without a date.`,
      });
    }
    const show = cell(row, "show");

    const rawKey = JSON.stringify(row);
    const firstSeen = rawSeen.get(rawKey);
    if (firstSeen === undefined) rawSeen.set(rawKey, rowNo);
    // Mapping-independent identity of the raw row (audit T-M1): re-importing the same file with a
    // different column mapping must not count the rows again.
    const rawN = (rawOccurrences.get(rawKey) ?? 0) + 1;
    rawOccurrences.set(rawKey, rawN);
    const rawId = `raw_${hashString(`${rawKey}#${rawN}`)}`;

    /* ---------- refund / tip / other rows ---------- */
    if (kind !== "sale") {
      const net = money("sourceNet");
      const price = money("itemPrice", { magnitude: true });
      const refundCol = money("refund", { magnitude: true });
      if (rowIssues.some((i) => i.severity === "error")) {
        rejected++;
        issues.push(...rowIssues);
        return;
      }
      let amount: Cents | null = net;
      if (amount === null) {
        if (kind === "refund") amount = refundCol !== null ? -refundCol : price !== null ? -price : null;
        else if (kind === "tip") amount = price;
        else amount = money("itemPrice");
      }
      if (amount === null) {
        rejected++;
        issues.push({
          code: "missing_amount",
          severity: "error",
          row: rowNo,
          message: `Row ${rowNo}: "${rawType}" row has no amount, so it can't be counted.`,
        });
        return;
      }
      // Keep the sign as written in the file's net column: negative = money taken back (refund),
      // positive = money returned (refund reversed / appeal won). Without a net column, a refund is negative.
      const adjKind: AdjustmentKind = kind;
      if (kind === "refund" && net === null) amount = -Math.abs(amount);
      const id = transactionId
        ? `tx_${hashString(transactionId)}`
        : `adj_${fingerprint([adjKind, rawType, orderId, date ?? null, amount, show])}`;
      if (existingIds.has(id) || existingIds.has(rawId)) {
        duplicates++;
        duplicateRows.add(rowNo);
        issues.push({ code: "duplicate_in_workspace", severity: "info", row: rowNo, message: `Row ${rowNo} (${rawType}${orderId ? `, order ${orderId}` : ""}) was already imported. Skipped.` });
        return;
      }
      issues.push(...rowIssues);
      adjustments.push({ id, rawId, importId, sourceRow: rowNo, kind: adjKind, rawType, transactionId, orderId, date: date ?? null, show, amount });
      return;
    }

    /* ---------- sale rows ---------- */
    if (!orderId) err("missing_required", "orderId", `Row ${rowNo}: Order ID is empty.`);
    const priceRaw = cell(row, "itemPrice");
    const itemPrice = money("itemPrice");
    if (priceRaw === null) err("missing_required", "itemPrice", `Row ${rowNo}: Sale price is empty.`);
    if (itemPrice !== null && itemPrice < 0) {
      err("negative_price", "itemPrice", `Row ${rowNo}: Sale price is negative. Refunds belong in a Refund column or a refund row.`);
    }

    let quantity = 1;
    const qRaw = cell(row, "quantity");
    if (qRaw !== null) {
      const q = Number(qRaw.replace(/,/g, ""));
      if (!Number.isInteger(q) || q <= 0) {
        rowIssues.push({ code: "invalid_quantity", severity: "warning", row: rowNo, field: "quantity", message: `Row ${rowNo}: quantity "${qRaw}" isn't a whole number. Using 1.` });
      } else quantity = q;
    }

    const shipping = money("shipping", { magnitude: true }) ?? 0;
    const tax = money("tax", { magnitude: true }) ?? 0;
    const sellerShipping = money("sellerShipping", { magnitude: true }) ?? 0;
    const commission = money("commissionFee", { magnitude: true });
    const processing = money("processingFee", { magnitude: true });
    const commissionTax = money("commissionTax", { magnitude: true });
    const processingTax = money("processingTax", { magnitude: true });
    const other = money("otherFees", { magnitude: true });
    const total = money("totalFees", { magnitude: true });
    const refund = money("refund", { magnitude: true }) ?? 0;
    const fileCost = money("cost", { magnitude: true });
    const sourceNet = money("sourceNet");
    const rawStatus = cell(row, "status");
    const status = parseStatus(rawStatus);
    if (status === "unknown") {
      rowIssues.push({ code: "unknown_status", severity: "warning", row: rowNo, field: "status", message: `Row ${rowNo}: status "${rawStatus}" isn't recognised. Counted as a completed sale — please review.` });
    }

    if (rowIssues.some((i) => i.severity === "error")) {
      rejected++;
      issues.push(...rowIssues);
      return;
    }

    const title = cell(row, "title") ?? "(untitled item)";
    const sku = cell(row, "sku");
    // Fingerprint: business identity of the line + occurrence index for legit repeats in one file.
    // A ledger transaction id, when the file has one, is the transaction's identity (several
    // transactions can belong to the same order). Otherwise fall back to a content fingerprint.
    const fp = fingerprint([orderId, sku, title.toLowerCase(), itemPrice, date ?? null, quantity]);
    const id = transactionId ? `tx_${hashString(transactionId)}` : `ln_${fp}`;

    if (firstSeen !== undefined) {
      rowIssues.push({ code: "identical_row_in_file", severity: "warning", row: rowNo, lineId: id, message: `Row ${rowNo} is identical to row ${firstSeen}. Kept both (one order can contain identical items) — remove one if it's an export glitch.` });
    }

    if (existingIds.has(id) || existingIds.has(rawId)) {
      duplicates++;
      duplicateRows.add(rowNo);
      issues.push({ code: "duplicate_in_workspace", severity: "info", row: rowNo, lineId: id, message: `Row ${rowNo} (order ${orderId}) was already imported. Skipped so it isn't counted twice.` });
      return;
    }

    issues.push(...rowIssues);
    const feeTax = commissionTax === null && processingTax === null ? null : (commissionTax ?? 0) + (processingTax ?? 0);
    lines.push({
      id,
      rawId,
      importId,
      sourceRow: rowNo,
      orderId: orderId!,
      transactionId: transactionId ?? null,
      placedDate: placedDate ?? null,
      currency: "USD",
      date: date ?? null,
      show,
      title,
      sku,
      quantity,
      itemPrice: itemPrice!,
      shipping,
      tax,
      sellerShipping,
      fileFees: { commission, processing, feeTax, other, total },
      refund,
      fileCost,
      status,
      rawStatus,
      sourceNet,
    });
  });

  for (const [currency, v] of segregated) {
    issues.push({
      code: "currency_unsupported",
      severity: "warning",
      message: `${v.rows} row${v.rows === 1 ? "" : "s"} in ${currency} ${v.rows === 1 ? "was" : "were"} set aside and not added to any total. ${PRODUCT_NAME} only sums USD; amounts in different currencies are never mixed.`,
    });
  }

  // The file's own net, over every row we didn't skip as a duplicate (rejected and cancelled rows included).
  let fileNet: Cents | null = mapping.sourceNet ? 0 : null;
  if (fileNet !== null) {
    for (let i = 0; i < rows.length; i++) {
      if (duplicateRows.has(i + 1) || segregatedRows.has(i + 1)) continue;
      const v = parseMoney(cell(rows[i]!, "sourceNet"));
      if (typeof v !== "number") {
        fileNet = null;
        break;
      }
      fileNet += v;
    }
  }

  return {
    lines,
    adjustments,
    issues,
    stats: {
      totalRows: rows.length,
      accepted: lines.length,
      adjustments: adjustments.length,
      duplicates,
      rejected,
      fileNet,
      segregated: [...segregated.entries()].map(([currency, v]) => ({ currency, ...v })),
    },
  };
}
