/**
 * Zod schemas for data crossing a trust boundary: workspace restored from localStorage
 * (may be stale or tampered with) and API request bodies.
 */
import { z } from "zod";
import { CANONICAL_FIELDS } from "./types";

const cents = z.number().int().safe();
const nnCents = cents.nonnegative();
const nullableCents = cents.nullable();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const shortText = (max: number) => z.string().max(max);
const splitBase = z.enum(["gross", "after_fees", "after_fees_and_costs"]);

const mappingSchema = z.partialRecord(z.enum(CANONICAL_FIELDS), z.string().max(200));

const splitRuleSchema = z.object({
  consignorBps: z.number().int().min(0).max(10_000),
  base: splitBase,
});

const ruleVersionSchema = z.object({
  id: shortText(64),
  consignorId: shortText(64),
  consignorBps: z.number().int().min(0).max(10_000),
  base: splitBase,
  costsConsidered: z.boolean(),
  effectiveFrom: isoDate,
  createdAt: z.string().max(40),
  note: shortText(140),
  supersedes: shortText(64).nullable(),
});

const saleLineSchema = z.object({
  id: shortText(64),
  rawId: shortText(64).optional(),
  importId: shortText(64),
  sourceRow: z.number().int().positive(),
  orderId: shortText(200),
  transactionId: shortText(200).nullable().optional(),
  date: isoDate.nullable(),
  placedDate: isoDate.nullable().optional(),
  currency: z.literal("USD").optional(),
  show: shortText(300).nullable(),
  title: shortText(500),
  sku: shortText(200).nullable(),
  quantity: z.number().int().positive(),
  itemPrice: cents,
  shipping: cents,
  tax: cents,
  sellerShipping: nnCents,
  fileFees: z.object({
    commission: nullableCents,
    processing: nullableCents,
    feeTax: nullableCents,
    other: nullableCents,
    total: nullableCents,
  }),
  refund: nnCents,
  fileCost: nullableCents,
  status: z.enum(["completed", "cancelled", "refunded", "partially_refunded", "unknown"]),
  rawStatus: shortText(200).nullable(),
  sourceNet: nullableCents,
});

const adjustmentSchema = z.object({
  id: shortText(64),
  rawId: shortText(64).optional(),
  importId: shortText(64),
  sourceRow: z.number().int().positive(),
  kind: z.enum(["refund", "tip", "other"]),
  rawType: shortText(200).nullable(),
  transactionId: shortText(200).nullable().optional(),
  orderId: shortText(200).nullable(),
  date: isoDate.nullable(),
  show: shortText(300).nullable(),
  amount: cents,
});

const entrySchema = z.object({
  kind: z.enum(["sale", "refund", "refund_reversal", "correction"]),
  date: isoDate.nullable(),
  lineId: shortText(64).nullable(),
  orderId: shortText(200).nullable(),
  transactionId: shortText(200).nullable(),
  title: shortText(500),
  ruleVersionId: shortText(64).nullable(),
  consignorBps: z.number().int().min(0).max(10_000).nullable(),
  base: splitBase.nullable(),
  splitBase: nullableCents,
  amount: cents,
  correctsSettlementId: shortText(80).nullable(),
  adjustmentId: shortText(64).nullable().optional(),
  breakdown: z
    .object({ gross: cents, refund: cents, fees: cents, shipping: cents, cost: nullableCents })
    .nullable()
    .optional(),
  note: shortText(600),
});

const settlementSchema = z.object({
  id: shortText(80),
  consignorId: shortText(64),
  number: z.number().int().positive(),
  periodStart: isoDate,
  periodEnd: isoDate,
  closedAt: z.string().max(40),
  openingBalance: cents,
  entries: z.array(entrySchema).max(50_000),
  periodAmount: cents,
  payouts: z.array(z.object({ id: shortText(64), amount: nnCents, date: isoDate })).max(5_000),
  closingBalance: cents,
  ruleVersions: z.array(ruleVersionSchema).max(500),
  acknowledgements: z.array(shortText(300)).max(20),
});

export const workspaceSchema = z.object({
  version: z.literal(1),
  imports: z
    .array(
      z.object({
        id: shortText(64),
        fileName: shortText(300),
        importedAt: z.string().max(40),
        totalRows: z.number().int().nonnegative(),
        accepted: z.number().int().nonnegative(),
        adjustments: z.number().int().nonnegative(),
        duplicates: z.number().int().nonnegative(),
        rejected: z.number().int().nonnegative(),
        segregated: z
          .array(z.object({ currency: shortText(10), rows: z.number().int().nonnegative(), net: nullableCents }))
          .max(50)
          .optional(),
        format: z.enum(["whatnot_weekly_orders", "whatnot_seller_api_financial", "whatnot_ledger", "spreadsheet"]).optional(),
        fileNet: nullableCents.optional(),
        mapping: mappingSchema,
      }),
    )
    .max(500),
  lines: z.array(saleLineSchema).max(100_000),
  adjustments: z.array(adjustmentSchema).max(100_000),
  consignors: z
    .array(
      z.object({
        id: shortText(64),
        name: shortText(80),
        tag: shortText(8),
        rule: splitRuleSchema,
        // optional only so workspaces saved before versioning still load; migrateWorkspace fills it
        rules: z.array(ruleVersionSchema).max(500).optional(),
      }),
    )
    .max(500),
  settlements: z.array(settlementSchema).max(10_000).optional(),
  ownerOverrides: z.record(z.string().max(64), z.string().max(64)),
  costs: z.record(z.string().max(64), nnCents),
  expenses: z
    .array(z.object({ id: shortText(64), label: shortText(80), amount: nnCents, show: shortText(300).nullable() }))
    .max(5_000),
  payouts: z
    .array(
      z.object({
        id: shortText(64),
        consignorId: shortText(64),
        amount: nnCents,
        date: isoDate,
        note: shortText(140),
        settlementId: shortText(80).nullable().optional(),
      }),
    )
    .max(10_000),
  settings: z.object({
    estimateMissingFees: z.boolean(),
    feeModel: z.object({
      commissionBps: z.number().int().min(0).max(10_000),
      processingBps: z.number().int().min(0).max(10_000),
      processingFixedCents: z.number().int().min(0).max(10_000),
      label: shortText(300),
    }),
  }),
});
