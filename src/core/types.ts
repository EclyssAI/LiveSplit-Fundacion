/**
 * Shared domain types. This file is the single source of truth for the shapes exchanged
 * between the financial engine (src/core) and the UI (src/app, src/components).
 * The UI must not re-implement any calculation defined in src/core.
 */
import type { Bps, Cents } from "./money";

export type { Bps, Cents };

/** Canonical fields the engine understands. Source CSV headers are mapped onto these. */
export const CANONICAL_FIELDS = [
  "orderId",
  "type",
  "date",
  "show",
  "title",
  "sku",
  "quantity",
  "itemPrice",
  "shipping",
  "tax",
  "sellerShipping",
  "commissionFee",
  "processingFee",
  "commissionTax",
  "processingTax",
  "otherFees",
  "totalFees",
  "refund",
  "cost",
  "status",
  "sourceNet",
] as const;
export type CanonicalField = (typeof CANONICAL_FIELDS)[number];

export const REQUIRED_FIELDS: readonly CanonicalField[] = ["orderId", "itemPrice"];

/** canonical field -> source header (exact header string from the file) */
export type ColumnMapping = Partial<Record<CanonicalField, string>>;

export type LineStatus = "completed" | "cancelled" | "refunded" | "partially_refunded" | "unknown";

export type IssueSeverity = "error" | "warning" | "info";

export type IssueCode =
  | "missing_required"
  | "invalid_money"
  | "invalid_date"
  | "invalid_quantity"
  | "negative_price"
  | "unknown_status"
  | "duplicate_in_workspace"
  | "identical_row_in_file"
  | "fees_missing"
  | "fee_total_mismatch"
  | "refund_exceeds_sale"
  | "cancelled_with_fees"
  | "source_net_mismatch"
  | "negative_split_base"
  | "missing_cost"
  | "missing_amount"
  | "refund_unmatched"
  | "refund_split_across_order"
  | "refund_on_cancelled"
  | "fees_partial";

export interface Issue {
  code: IssueCode;
  severity: IssueSeverity;
  /** 1-based data row number in the source file (header excluded), when applicable */
  row?: number;
  lineId?: string;
  field?: CanonicalField;
  message: string;
}

export type FeeSource = "file" | "estimated" | "none";

export interface SaleLine {
  /** Stable id derived from content fingerprint; identical rows across imports share it. */
  id: string;
  /** Mapping-independent fingerprint of the raw CSV row (duplicate protection when mapping changes). */
  rawId?: string;
  importId: string;
  sourceRow: number;
  orderId: string;
  /** ISO date YYYY-MM-DD, or null when absent */
  date: string | null;
  show: string | null;
  title: string;
  sku: string | null;
  quantity: number;
  /** Price the seller sold at, after seller-funded coupons (Whatnot: POST_COUPON_PRICE). */
  itemPrice: Cents;
  /** Shipping paid by the buyer (pass-through; only used to estimate processing fees). */
  shipping: Cents;
  /** Sales tax collected from the buyer (pass-through; only used to estimate processing fees). */
  tax: Cents;
  /** Shipping the SELLER paid for this sale (Whatnot: SHIPPING_FEE, e.g. giveaways). Deducted. */
  sellerShipping: Cents;
  /** Fees exactly as stated in the file (magnitudes). null = column absent/empty. */
  fileFees: {
    commission: Cents | null;
    processing: Cents | null;
    /** tax charged on platform fees (Whatnot: TAX_ON_COMMISSION_FEE + TAX_ON_PAYMENT_PROCESSING_FEE) */
    feeTax: Cents | null;
    other: Cents | null;
    total: Cents | null;
  };
  /** Refund stated on the same row (spreadsheet-style files). Separate refund rows become Adjustments. */
  refund: Cents;
  /** Cost of goods stated in the file (Whatnot: COST_OF_GOODS), if any. */
  fileCost: Cents | null;
  status: LineStatus;
  rawStatus: string | null;
  /** Seller earnings as stated by the source file, used only for reconciliation. */
  sourceNet: Cents | null;
}

export type AdjustmentKind = "refund" | "tip" | "other";

/**
 * A non-sale money movement from the file: refund rows (often in a later week than the sale),
 * tips, seller shipping charges, other adjustments. amount is the SIGNED effect on the seller's
 * cash (refunds negative, tips positive).
 */
export interface Adjustment {
  id: string;
  rawId?: string;
  importId: string;
  sourceRow: number;
  kind: AdjustmentKind;
  rawType: string | null;
  orderId: string | null;
  date: string | null;
  show: string | null;
  amount: Cents;
}

export interface ImportBatch {
  id: string;
  fileName: string;
  importedAt: string;
  totalRows: number;
  accepted: number;
  adjustments: number;
  duplicates: number;
  rejected: number;
  /** Σ of the file's own net column over every non-duplicate row read (incl. rejected/cancelled), as written.
   *  null/undefined when the column isn't mapped or some row had no readable net → can't reconcile. */
  fileNet?: Cents | null;
  mapping: ColumnMapping;
}

export type SplitBase =
  /** sale price minus refunds */
  | "gross"
  /** sale price minus refunds minus platform fees */
  | "after_fees"
  /** sale price minus refunds minus platform fees minus item costs the seller paid */
  | "after_fees_and_costs";

export interface SplitRule {
  /** consignor share in basis points: 6000 = 60% */
  consignorBps: Bps;
  base: SplitBase;
}

export interface Consignor {
  id: string;
  name: string;
  /** Short tag. Lines whose title contains "[TAG]" or whose SKU starts with "TAG-" auto-assign. */
  tag: string;
  rule: SplitRule;
}

export const SELF_OWNER = "self" as const;
export type OwnerId = typeof SELF_OWNER | string;

export interface Expense {
  id: string;
  label: string;
  amount: Cents;
  /** Optional show the expense belongs to (for per-show results). */
  show: string | null;
}

export interface Payout {
  id: string;
  consignorId: string;
  amount: Cents;
  /** ISO date */
  date: string;
  note: string;
}

export interface FeeModel {
  /** commission applied to item price */
  commissionBps: Bps;
  /** payment processing rate applied to the order total (item + shipping + tax) */
  processingBps: Bps;
  /** fixed processing amount charged once per order */
  processingFixedCents: Cents;
  /** human label + source of these numbers, shown wherever estimates are displayed */
  label: string;
}

export interface WorkspaceSettings {
  /** When the file has no fee columns, estimate fees with feeModel (clearly labelled). */
  estimateMissingFees: boolean;
  feeModel: FeeModel;
}

export interface Workspace {
  version: 1;
  imports: ImportBatch[];
  lines: SaleLine[];
  adjustments: Adjustment[];
  consignors: Consignor[];
  /** lineId -> owner. Absent = auto (tag match) or self. */
  ownerOverrides: Record<string, OwnerId>;
  /** lineId -> cost the seller paid for this item (COGS for own items; extra costs for consigned).
   *  Overrides any cost stated in the file. */
  costs: Record<string, Cents>;
  /** Period/show-level costs (supplies, giveaways, labels not in the file...). */
  expenses: Expense[];
  payouts: Payout[];
  settings: WorkspaceSettings;
}

/* ---------- Engine outputs ---------- */

export interface LineResult {
  line: SaleLine;
  owner: OwnerId;
  ownerSource: "override" | "tag" | "default";
  excluded: boolean;
  gross: Cents;
  /** total refund: same-row refund + refund rows matched by order id */
  refund: Cents;
  refundFromAdjustments: Cents;
  fees: FeeBreakdown;
  feeSource: FeeSource;
  /** shipping the seller paid for this sale */
  shippingCost: Cents;
  /** gross - refund - fees - seller-paid shipping */
  netAfterFees: Cents;
  cost: Cents | null;
  costSource: "manual" | "file" | null;
  splitBase: Cents | null;
  consignorShare: Cents;
  /** consignor share lost because of refund rows from a later report (late-refund clawback); 0 otherwise */
  clawback: Cents;
  sellerShare: Cents;
  /** null when it cannot be determined (own item with unknown cost) */
  sellerProfit: Cents | null;
  issues: Issue[];
}

export interface FeeBreakdown {
  commission: Cents;
  processing: Cents;
  feeTax: Cents;
  other: Cents;
  total: Cents;
}

export interface Totals {
  lines: number;
  orders: number;
  gross: Cents;
  refunds: Cents;
  fees: FeeBreakdown;
  feesEstimated: Cents;
  sellerShipping: Cents;
  netAfterFees: Cents;
  tips: Cents;
  otherAdjustments: Cents;
  /** refund rows whose sale isn't in the workspace (still deducted from profit) */
  unmatchedRefunds: Cents;
  shippingCollected: Cents;
  taxCollected: Cents;
  itemCosts: Cents;
  expenses: Cents;
  consignorShare: Cents;
  /** Seller result after fees, consignor shares, known costs and expenses. */
  estimatedProfit: Cents;
  profitComplete: boolean;
  ownLinesMissingCost: number;
  cancelledLines: number;
  refundedLines: number;
}

export interface ShowResult {
  show: string;
  firstDate: string | null;
  totals: Totals;
}

export interface ConsignorResult {
  consignor: Consignor;
  lines: LineResult[];
  itemsSold: number;
  gross: Cents;
  splitBase: Cents;
  owed: Cents;
  /** total share removed by late refunds (already reflected in owed/balance) */
  clawbacks: Cents;
  /** items whose share depends on a cost that hasn't been entered (rule "after fees and costs").
   *  When > 0, owed/balance are an UPPER BOUND and must not be presented as final. */
  linesMissingCost: number;
  paid: Cents;
  balance: Cents;
  payouts: Payout[];
}

/**
 * Ties LiveSplit's numbers back to the file. Available when every counted sale row carries
 * the file's own net amount (Whatnot: TRANSACTION_AMOUNT) and fees came from the file.
 */
export interface Reconciliation {
  available: boolean;
  linesCompared: number;
  /** sum of the file's net amounts (sale rows + refund/tip/other rows) */
  fileTotal: Cents;
  /** LiveSplit's net for the same rows */
  computedTotal: Cents;
  difference: Cents;
  mismatchedLines: number;
}

export interface Ledger {
  totals: Totals;
  ownTotals: Totals;
  consignedTotals: Totals;
  lines: LineResult[];
  byShow: ShowResult[];
  consignors: ConsignorResult[];
  adjustments: { adjustment: Adjustment; matchedLineId: string | null }[];
  reconciliation: Reconciliation;
  issues: Issue[];
  feeSourceSummary: { file: number; estimated: number; none: number };
}
