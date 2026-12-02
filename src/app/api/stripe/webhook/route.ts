import { BillingError, handleWebhook } from "@/server/billing";
import { isDbConfigured } from "@/server/db";

export const runtime = "nodejs";

/** Stripe → ShowSplit. The RAW body is needed for signature verification (no JSON parsing before it). */
export async function POST(req: Request): Promise<Response> {
  if (!isDbConfigured() || !process.env.STRIPE_WEBHOOK_SECRET) return new Response("not configured", { status: 503 });
  const raw = await req.text();
  if (raw.length > 512_000) return new Response("too large", { status: 413 });
  try {
    const r = await handleWebhook(raw, req.headers.get("stripe-signature"));
    return new Response(r.body, { status: r.status });
  } catch (e) {
    if (e instanceof BillingError) return new Response(e.message, { status: e.status });
    return new Response("error", { status: 500 }); // Stripe retries
  }
}
