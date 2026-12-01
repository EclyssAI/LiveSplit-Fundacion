/**
 * HTTP contract shared by route handlers (src/app/api/**) and the UI.
 * Validation happens server-side with these exact schemas; the UI imports the types.
 */
import { z } from "zod";

export const PLAN_INTEREST = ["monthly_9_99", "annual_99", "just_curious"] as const;
export const SELLER_TYPES = ["cards_tcg", "sports_breaks", "vintage_clothing", "sneakers", "coins", "general", "other"] as const;

/** Minimal early-access interest (no financial data, ever). */
export const interestRequestSchema = z.object({
  email: z.email().max(254).transform((e) => e.toLowerCase()),
  sellsOnWhatnot: z.enum(["yes", "planning", "no"]),
  consignors: z.enum(["0", "1-3", "4-10", "10+"]),
  wouldPay: z.enum(["yes", "maybe", "no"]),
  volunteer: z.boolean(),
  /** honeypot: humans leave it empty; a filled value gets a fake success and nothing is stored */
  website: z.string().max(500).optional().default(""),
  source: z.string().max(60).optional(),
});
export const interestDeleteSchema = z.object({ email: z.email().max(254).transform((e) => e.toLowerCase()) });
export type InterestRequest = z.input<typeof interestRequestSchema>;

export type InterestResponse = { ok: true; position: number } | { ok: false; error: string };

export const EVENT_NAMES = [
  "landing_view",
  "cta_demo_click",
  "demo_started",
  "sample_loaded",
  "csv_uploaded",
  "mapping_confirmed",
  "split_rule_changed",
  "statement_viewed",
  "export_csv",
  "export_pdf",
  "pricing_view",
  "pricing_cta_click",
  "interest_submitted",
  "statement_closed",
  "payment_recorded",
] as const;
export type EventName = (typeof EVENT_NAMES)[number];

export const eventRequestSchema = z.object({
  name: z.enum(EVENT_NAMES),
  /** anonymous random id generated in the browser; no personal data */
  sessionId: z.string().regex(/^[a-z0-9]{8,40}$/),
  // No personal data: string props that look like an email address or a long number are refused.
  props: z
    .record(
      z.string().regex(/^[a-z_]{1,40}$/, "event prop keys are lowercase words"),
      z.union([
        z
          .string()
          .max(80)
          .refine((v) => !/@|\d{7,}/.test(v), "no personal data in event props"),
        z.number(),
        z.boolean(),
      ]),
    )
    .optional(),
});
export type EventRequest = z.infer<typeof eventRequestSchema>;

export type EventResponse = { ok: true } | { ok: false; error: string };

export type MetricsResponse = {
  ok: true;
  counts: Partial<Record<EventName, number>>;
  uniqueSessions: Partial<Record<EventName, number>>;
  interest: { total: number; byPlan: Record<string, number>; bySellerType: Record<string, number>; consigns: Record<string, number> };
};
