/**
 * ShowSplit Pro billing (Stripe Checkout + Billing + Customer Portal). No Stripe Connect: ShowSplit only
 * charges its own subscription and never moves sellers' or consignors' money.
 *
 * Rules (docs/billing/BILLING.md):
 * - The price comes from the server (STRIPE_PRICE_ID allowlist), never from the client.
 * - Access is granted ONLY from verified webhooks, never from the success page.
 * - Webhook state is re-fetched from Stripe (subscriptions are the source of truth), so duplicate and
 *   out-of-order events converge to the same stored state; processed event ids make handlers idempotent.
 * - Live keys are refused unless LIVE_PAYMENTS_ENABLED=1 (go-live gate).
 */
import Stripe from "stripe";
import { getDb } from "./db";
import type { SessionUser } from "./auth";

/** The slice of the Stripe SDK we use (lets tests inject a fake for API reads). */
export interface StripeLike {
  customers: { create(p: Stripe.CustomerCreateParams): Promise<{ id: string }> };
  checkout: { sessions: { create(p: Stripe.Checkout.SessionCreateParams): Promise<{ id: string; url: string | null }> } };
  billingPortal: { sessions: { create(p: Stripe.BillingPortal.SessionCreateParams): Promise<{ url: string }> } };
  subscriptions: { retrieve(id: string): Promise<Stripe.Subscription> };
  charges: { retrieve(id: string): Promise<Stripe.Charge> };
  webhooks: { constructEvent(body: string, sig: string, secret: string): Stripe.Event };
}

export class BillingError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export function billingConfig() {
  return {
    checkoutEnabled: process.env.CHECKOUT_ENABLED === "1",
    priceId: process.env.STRIPE_PRICE_ID ?? "",
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
    appUrl: (process.env.APP_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "https://showsplit-demo.vercel.app").replace(/\/$/, ""),
  };
}

let client: StripeLike | null = null;
export function getStripe(): StripeLike {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  if (!key) throw new BillingError("Billing is not configured.", 503);
  if (/^(sk|rk)_live_/.test(key) && process.env.LIVE_PAYMENTS_ENABLED !== "1") {
    throw new BillingError("Live payments are disabled (go-live gate).", 503);
  }
  client = new Stripe(key) as unknown as StripeLike;
  return client;
}
export function setStripeForTests(s: StripeLike | null): void {
  client = s;
}

/* ---------------- entitlement ---------------- */

export interface SubscriptionRow {
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  status: string;
  price_id: string | null;
  current_period_end: string | Date | null;
  cancel_at_period_end: boolean;
  access_hold: string | null;
}

/**
 * Pro access policy: active/trialing subscription on the authorised price, period not over, no refund/dispute hold.
 * past_due (a renewal payment failed): access pauses until Stripe collects the payment (Smart Retries / card update).
 * Cancel at period end: access continues until current_period_end, then the subscription becomes canceled.
 */
export function hasPro(row: SubscriptionRow | null | undefined, now = new Date(), priceId = billingConfig().priceId): boolean {
  if (!row || row.access_hold) return false;
  if (!["active", "trialing"].includes(row.status)) return false;
  if (priceId && row.price_id !== priceId) return false;
  const end = row.current_period_end ? new Date(row.current_period_end) : null;
  return !!end && end.getTime() > now.getTime();
}

export async function getSubscription(userId: string): Promise<SubscriptionRow | null> {
  const rows = await (await getDb()).query<SubscriptionRow & Record<string, unknown>>("select * from subscriptions where user_id = $1", [userId]);
  return rows[0] ?? null;
}

/* ---------------- checkout & portal ---------------- */

export async function createCheckout(user: SessionUser): Promise<string> {
  const cfg = billingConfig();
  if (!cfg.checkoutEnabled) throw new BillingError("Checkout is not available yet.", 503);
  if (!cfg.priceId) throw new BillingError("Billing is not configured.", 503);
  const stripe = getStripe();
  const db = await getDb();
  const sub = await getSubscription(user.id);
  if (hasPro(sub)) throw new BillingError("You already have ShowSplit Pro.", 409);
  let customerId = sub?.stripe_customer_id ?? null;
  if (!customerId) {
    customerId = (await stripe.customers.create({ email: user.email, metadata: { user_id: user.id } })).id;
    await db.query(
      `insert into subscriptions (user_id, stripe_customer_id) values ($1, $2)
       on conflict (user_id) do update set stripe_customer_id = coalesce(subscriptions.stripe_customer_id, excluded.stripe_customer_id), updated_at = now()`,
      [user.id, customerId],
    );
  }
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: user.id,
    line_items: [{ price: cfg.priceId, quantity: 1 }], // server-side allowlisted price only
    subscription_data: { metadata: { user_id: user.id } },
    success_url: `${cfg.appUrl}/account?checkout=success`,
    cancel_url: `${cfg.appUrl}/account?checkout=cancelled`,
  });
  if (!session.url) throw new BillingError("Stripe did not return a checkout URL.", 502);
  return session.url;
}

export async function createPortal(user: SessionUser): Promise<string> {
  const sub = await getSubscription(user.id);
  if (!sub?.stripe_customer_id) throw new BillingError("There is no subscription to manage yet.", 404);
  const portal = await getStripe().billingPortal.sessions.create({ customer: sub.stripe_customer_id, return_url: `${billingConfig().appUrl}/account` });
  return portal.url;
}

/* ---------------- webhooks ---------------- */

function periodEnd(sub: Stripe.Subscription): number | null {
  // Newer API versions report the period on the subscription items; older ones on the subscription.
  const item = sub.items?.data?.[0] as (Stripe.SubscriptionItem & { current_period_end?: number }) | undefined;
  const legacy = (sub as unknown as { current_period_end?: number }).current_period_end;
  return item?.current_period_end ?? legacy ?? null;
}

const idOf = (x: string | { id: string } | null | undefined) => (typeof x === "string" ? x : (x?.id ?? null));

/** Re-fetch the subscription from Stripe and store its CURRENT state for the customer's user. */
async function syncSubscription(stripe: StripeLike, subscriptionId: string): Promise<void> {
  const sub = await stripe.subscriptions.retrieve(subscriptionId);
  const customerId = idOf(sub.customer);
  const db = await getDb();
  const owner = await db.query<{ user_id: string }>("select user_id from subscriptions where stripe_customer_id = $1", [customerId]);
  if (!owner[0]) return; // not our customer: ignore (no metadata-based mapping by default)
  const end = periodEnd(sub);
  await db.query(
    `update subscriptions set stripe_subscription_id = $2, status = $3, price_id = $4, current_period_end = $5,
       cancel_at_period_end = $6, updated_at = now() where user_id = $1`,
    [owner[0].user_id, sub.id, sub.status, sub.items?.data?.[0]?.price?.id ?? null, end ? new Date(end * 1000).toISOString() : null, !!sub.cancel_at_period_end],
  );
}

async function holdForCharge(stripe: StripeLike, chargeId: string, hold: string | null): Promise<void> {
  const charge = await stripe.charges.retrieve(chargeId);
  const customerId = idOf(charge.customer);
  if (!customerId) return;
  await (await getDb()).query("update subscriptions set access_hold = $2, updated_at = now() where stripe_customer_id = $1", [customerId, hold]);
}

function subscriptionIdFromInvoice(inv: Stripe.Invoice): string | null {
  const parent = (inv as unknown as { parent?: { subscription_details?: { subscription?: string | { id: string } } } }).parent;
  const legacy = (inv as unknown as { subscription?: string | { id: string } }).subscription;
  return idOf(parent?.subscription_details?.subscription ?? legacy ?? null);
}

export type WebhookResult = { status: number; body: string };

export async function handleWebhook(rawBody: string, signature: string | null, stripe: StripeLike = getStripe()): Promise<WebhookResult> {
  const { webhookSecret } = billingConfig();
  if (!webhookSecret || !signature) return { status: 400, body: "missing signature" };
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return { status: 400, body: "invalid signature" };
  }
  const db = await getDb();
  const obj = event.data.object as { id?: string };
  const fresh = await db.query("insert into stripe_events (id, type, object_key) values ($1, $2, $3) on conflict (id) do nothing returning id", [
    event.id,
    event.type,
    `${event.type}:${obj.id ?? ""}`,
  ]);
  if (!fresh.length) return { status: 200, body: "duplicate" };
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object as Stripe.Checkout.Session;
        if (s.mode !== "subscription" || !s.client_reference_id) break;
        // Link only if the session's customer is the one we created for this user (object graph, not metadata).
        const rows = await db.query<{ stripe_customer_id: string | null }>("select stripe_customer_id from subscriptions where user_id = $1", [s.client_reference_id]);
        if (!rows[0] || rows[0].stripe_customer_id !== idOf(s.customer)) break;
        const subId = idOf(s.subscription);
        if (subId) await syncSubscription(stripe, subId);
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await syncSubscription(stripe, (event.data.object as Stripe.Subscription).id);
        break;
      case "invoice.paid":
      case "invoice.payment_failed": {
        const subId = subscriptionIdFromInvoice(event.data.object as Stripe.Invoice);
        if (subId) await syncSubscription(stripe, subId);
        break;
      }
      case "charge.refunded": {
        const c = event.data.object as Stripe.Charge;
        if (c.amount_refunded >= c.amount) await holdForCharge(stripe, c.id, "refunded"); // full refund ends access
        break;
      }
      case "charge.dispute.created":
        await holdForCharge(stripe, idOf((event.data.object as Stripe.Dispute).charge)!, "dispute");
        break;
      case "charge.dispute.closed": {
        const d = event.data.object as Stripe.Dispute;
        await holdForCharge(stripe, idOf(d.charge)!, d.status === "won" ? null : "dispute");
        break;
      }
      default:
        break;
    }
  } catch (e) {
    // Let Stripe retry: forget the event id so the retry is processed.
    await db.query("delete from stripe_events where id = $1", [event.id]);
    throw e;
  }
  return { status: 200, body: "ok" };
}
