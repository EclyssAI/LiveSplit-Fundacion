import { CANONICAL_FIELDS, REQUIRED_FIELDS, type CanonicalField, type ColumnMapping } from "./types";

/**
 * Header aliases per canonical field, matched after normalisation (lowercase, alphanumerics only).
 * The list deliberately covers several naming styles because export formats change and
 * sellers often pre-process files in spreadsheets. Matching is exact on the normalised key
 * first, then by "contains" for a small set of safe keywords.
 * See docs/research/whatnot-platform-facts.md for which names are documented vs assumed.
 */
export const FIELD_ALIASES: Record<CanonicalField, string[]> = {
  orderId: ["order id", "order_id", "order number", "order #", "order no", "order", "transaction id"],
  type: ["transaction type", "transaction_type", "type", "row type", "entry type"],
  date: ["transaction completed at utc", "order placed at utc", "date", "order date", "sale date", "sold date", "date sold", "created at", "created date", "placed at", "purchase date"],
  show: ["livestream title", "show name", "show", "show title", "livestream name", "livestream", "stream name", "stream", "livestream id", "show id"],
  title: ["listing title", "product name", "item name", "item", "title", "product", "product title", "listing", "item title", "description"],
  sku: ["sku", "seller sku", "custom sku", "product id", "item id", "listing id"],
  quantity: ["quantity sold", "quantity", "qty", "units"],
  itemPrice: ["post coupon price", "sold price", "sale price", "item price", "price", "winning bid", "subtotal", "item subtotal", "original item price", "amount", "gross sales"],
  shipping: ["buyer shipping", "shipping paid by buyer", "shipping charged", "shipping price", "shipping"],
  tax: ["sales tax", "tax", "taxes", "tax collected", "sales tax collected"],
  sellerShipping: ["shipping fee", "seller shipping", "shipping cost", "label cost", "shipping label", "seller paid shipping"],
  commissionFee: ["commission fee", "commission", "whatnot fee", "seller fee", "platform fee", "marketplace fee", "selling fee"],
  processingFee: ["payment processing fee", "processing fee", "payment fee", "payment processing"],
  commissionTax: ["tax on commission fee", "tax on commission"],
  processingTax: ["tax on payment processing fee", "tax on processing fee"],
  otherFees: ["other fees", "boost fee", "promotion fee", "show boost"],
  totalFees: ["total fees", "fees", "fee total", "total fee"],
  refund: ["refund amount", "refund", "refunds", "refunded amount", "amount refunded"],
  cost: ["cost of goods", "cogs", "cost", "item cost", "unit cost", "purchase price", "cost basis"],
  status: ["order status", "status", "state", "fulfillment status"],
  sourceNet: ["transaction amount", "net earnings", "net", "earnings", "seller earnings", "net payout", "net proceeds", "payout amount", "payout", "total earnings", "seller payout"],
};

export function normaliseHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export interface MappingResult {
  mapping: ColumnMapping;
  /** Source headers not mapped to anything (never stored by the engine). */
  ignoredHeaders: string[];
  missingRequired: CanonicalField[];
  /** 0..1, share of canonical "core" fields detected */
  confidence: number;
}

const CORE_FOR_CONFIDENCE: CanonicalField[] = ["orderId", "itemPrice", "date", "title", "show", "totalFees"];

export function detectMapping(headers: readonly string[]): MappingResult {
  const mapping: ColumnMapping = {};
  const used = new Set<string>();
  const byKey = new Map<string, string>();
  for (const h of headers) {
    const k = normaliseHeader(h);
    if (!byKey.has(k)) byKey.set(k, h);
  }
  // Alias order is priority order (e.g. POST_COUPON_PRICE beats ORIGINAL_ITEM_PRICE).
  for (const field of CANONICAL_FIELDS) {
    for (const alias of FIELD_ALIASES[field]) {
      const h = byKey.get(normaliseHeader(alias));
      if (h && !used.has(h)) {
        mapping[field] = h;
        used.add(h);
        break;
      }
    }
  }
  const ignoredHeaders = headers.filter((h) => !used.has(h));
  const missingRequired = REQUIRED_FIELDS.filter((f) => !mapping[f]);
  const feeLike = mapping.totalFees || mapping.commissionFee || mapping.processingFee;
  const hits = CORE_FOR_CONFIDENCE.filter((f) => (f === "totalFees" ? feeLike : mapping[f])).length;
  return { mapping, ignoredHeaders, missingRequired, confidence: hits / CORE_FOR_CONFIDENCE.length };
}

/** Validate a user-edited mapping: headers must exist and not be reused. */
export function validateMapping(mapping: ColumnMapping, headers: readonly string[]): string[] {
  const problems: string[] = [];
  const seen = new Map<string, CanonicalField>();
  for (const [field, header] of Object.entries(mapping) as [CanonicalField, string | undefined][]) {
    if (!header) continue;
    if (!headers.includes(header)) problems.push(`Column "${header}" is not in this file.`);
    const prev = seen.get(header);
    if (prev) problems.push(`Column "${header}" is mapped to both ${FIELD_LABELS[prev]} and ${FIELD_LABELS[field]}.`);
    seen.set(header, field);
  }
  for (const f of REQUIRED_FIELDS) {
    if (!mapping[f]) problems.push(`${FIELD_LABELS[f]} is required.`);
  }
  return problems;
}

export const FIELD_LABELS: Record<CanonicalField, string> = {
  orderId: "Order ID",
  type: "Transaction type",
  date: "Date",
  show: "Show",
  title: "Item name",
  sku: "SKU / Item ID",
  quantity: "Quantity",
  itemPrice: "Sale price",
  shipping: "Shipping paid by buyer",
  tax: "Sales tax",
  sellerShipping: "Shipping you paid",
  commissionFee: "Commission fee",
  processingFee: "Payment processing fee",
  commissionTax: "Tax on commission",
  processingTax: "Tax on processing fee",
  otherFees: "Other fees",
  totalFees: "Total fees",
  refund: "Refund",
  cost: "Cost of goods",
  status: "Status",
  sourceNet: "Net amount (from file)",
};
