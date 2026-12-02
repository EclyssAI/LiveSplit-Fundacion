/**
 * Billing + accounts (TASK 05). In-memory Postgres (PGlite), real Stripe webhook signatures
 * (Stripe SDK test-header helper), and a fake Stripe API for reads — no network, test values only.
 */
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import Stripe from "stripe";

process.env.DB_DRIVER = "pglite";
process.env.ACCOUNTS_ENABLED = "1";
process.env.CHECKOUT_ENABLED = "1";
process.env.STRIPE_PRICE_ID = "price_test_pro";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_unit_test_secret";
process.env.APP_URL = "https://app.test";
process.env.LIVESPLIT_TRUST_XFF = "1"; // per-request client keys so the rate limiter doesn't couple tests
let ip = 0;

const { setStripeForTests, handleWebhook, hasPro, getSubscription, getStripe, BillingError } = await import("@/server/billing");
const { getDb, resetDbForTests } = await import("@/server/db");
const signup = await import("@/app/api/auth/signup/route");
const login = await import("@/app/api/auth/login/route");
const me = await import("@/app/api/auth/me/route");
const checkout = await import("@/app/api/billing/checkout/route");
const portal = await import("@/app/api/billing/portal/route");
const workspace = await import("@/app/api/workspace/route");
const webhookRoute = await import("@/app/api/stripe/webhook/route");
const { createWorkspace } = await import("@/core/workspace");

const SECRET = process.env.STRIPE_WEBHOOK_SECRET!;
const real = new Stripe("sk_test_unit_placeholder");
const DAY = 86_400;
const now = () => Math.floor(Date.now() / 1000);

/* ---------- fake Stripe API (only what billing.ts reads) ---------- */
type Sub = { id: string; customer: string; status: string; cancel_at_period_end: boolean; items: { data: { price: { id: string }; current_period_end: number }[] } };
const fake = {
  subs: new Map<string, Sub>(),
  charges: new Map<string, { id: string; customer: string; amount: number; amount_refunded: number }>(),
  checkoutParams: [] as Stripe.Checkout.SessionCreateParams[],
  nextCustomer: 0,
};
const stripe = {
  customers: { create: async () => ({ id: `cus_${++fake.nextCustomer}` }) },
  checkout: {
    sessions: {
      create: async (p: Stripe.Checkout.SessionCreateParams) => {
        fake.checkoutParams.push(p);
        return { id: "cs_test_1", url: "https://checkout.stripe.com/c/pay/cs_test_1" };
      },
    },
  },
  billingPortal: { sessions: { create: async () => ({ url: "https://billing.stripe.com/p/session/test" }) } },
  subscriptions: {
    retrieve: async (id: string) => {
      const s = fake.subs.get(id);
      if (!s) throw new Error("no such subscription");
      return structuredClone(s) as unknown as Stripe.Subscription;
    },
  },
  charges: { retrieve: async (id: string) => structuredClone(fake.charges.get(id)!) as unknown as Stripe.Charge },
  webhooks: { constructEvent: (b: string, s: string, k: string) => real.webhooks.constructEvent(b, s, k) },
};

let evt = 0;
function signed(type: string, object: object, id = `evt_${++evt}`) {
  const payload = JSON.stringify({ id, object: "event", type, created: now(), data: { object } });
  return { payload, sig: real.webhooks.generateTestHeaderString({ payload, secret: SECRET }), id };
}
const deliver = (type: string, object: object, id?: string) => {
  const e = signed(type, object, id);
  return handleWebhook(e.payload, e.sig, stripe);
};

/* ---------- HTTP helpers ---------- */
const H = { "content-type": "application/json", host: "app.test", origin: "https://app.test" };
const post = (body: unknown, cookie = "") =>
  new Request("https://app.test/api", { method: "POST", headers: { ...H, cookie, "x-forwarded-for": `10.0.0.${++ip}` }, body: JSON.stringify(body) });
async function newUser(email: string): Promise<{ cookie: string; id: string }> {
  const res = await signup.POST(post({ email, password: "correct horse battery" }));
  expect(res.status).toBe(201);
  const cookie = res.headers.get("set-cookie")!.split(";")[0]!;
  const body = (await res.json()) as { user: { id: string } };
  return { cookie, id: body.user.id };
}
const meOf = async (cookie: string) =>
  (await (await me.GET(new Request("https://app.test/api/auth/me", { headers: { cookie } }))).json()) as { pro: boolean; user: { id: string } | null };

/** Approved Checkout: creates customer via our endpoint, then Stripe sends the usual events. */
async function subscribe(u: { cookie: string; id: string }, subId: string, status = "active") {
  const res = await checkout.POST(post({}, u.cookie));
  expect(res.status).toBe(200);
  const customer = (await getSubscription(u.id))!.stripe_customer_id!;
  fake.subs.set(subId, { id: subId, customer, status, cancel_at_period_end: false, items: { data: [{ price: { id: "price_test_pro" }, current_period_end: now() + 30 * DAY }] } });
  return customer;
}

beforeAll(() => setStripeForTests(stripe));
beforeEach(async () => {
  resetDbForTests();
  await getDb();
  fake.subs.clear();
  fake.charges.clear();
  fake.checkoutParams = [];
});

describe("accounts & isolation", () => {
  it("signs up, logs in with the right password only, and never reveals whether an email exists", async () => {
    await newUser("a@example.com");
    expect((await login.POST(post({ email: "a@example.com", password: "correct horse battery" }))).status).toBe(200);
    const wrong = await login.POST(post({ email: "a@example.com", password: "wrong password!!" }));
    const missing = await login.POST(post({ email: "nobody@example.com", password: "wrong password!!" }));
    expect(wrong.status).toBe(401);
    expect(await wrong.json()).toEqual(await missing.json());
    const dbRows = await (await getDb()).query<{ password_hash: string }>("select password_hash from users");
    expect(dbRows[0]!.password_hash).toMatch(/^scrypt\$/);
  });

  it("blocks cross-site posts and duplicate emails", async () => {
    await newUser("a@example.com");
    expect((await signup.POST(post({ email: "a@example.com", password: "another long pw" }))).status).toBe(409);
    const cross = new Request("https://app.test/api", { method: "POST", headers: { ...H, origin: "https://evil.test" }, body: "{}" });
    expect((await signup.POST(cross)).status).toBe(403);
  });

  it("access without subscription: workspace is refused (402) and anonymous is refused (401)", async () => {
    const u = await newUser("a@example.com");
    expect((await workspace.GET(new Request("https://app.test/api/workspace", { headers: { cookie: u.cookie } }))).status).toBe(402);
    expect((await workspace.GET(new Request("https://app.test/api/workspace"))).status).toBe(401);
    expect((await workspace.GET(new Request("https://app.test/api/workspace", { headers: { cookie: "ss_session=forgedforgedforgedforged" } }))).status).toBe(401);
  });

  it("another user's data: each Pro user only ever reads their own workspace", async () => {
    const a = await newUser("a@example.com");
    const b = await newUser("b@example.com");
    await subscribe(a, "sub_a");
    await subscribe(b, "sub_b");
    expect((await deliver("customer.subscription.created", { id: "sub_a" })).status).toBe(200);
    expect((await deliver("customer.subscription.created", { id: "sub_b" })).status).toBe(200);
    const wsA = { ...createWorkspace(), consignors: [] };
    const put = new Request("https://app.test/api/workspace", { method: "PUT", headers: { ...H, cookie: a.cookie }, body: JSON.stringify(wsA) });
    expect((await workspace.PUT(put)).status).toBe(200);
    const readB = (await (await workspace.GET(new Request("https://app.test/api/workspace", { headers: { cookie: b.cookie } }))).json()) as { workspace: unknown };
    expect(readB.workspace).toBeNull();
    const readA = (await (await workspace.GET(new Request("https://app.test/api/workspace", { headers: { cookie: a.cookie } }))).json()) as { workspace: unknown };
    expect(readA.workspace).toEqual(wsA);
    // Invalid workspace payloads are rejected (schema-validated, never stored blindly).
    const bad = new Request("https://app.test/api/workspace", { method: "PUT", headers: { ...H, cookie: a.cookie }, body: JSON.stringify({ version: 99 }) });
    expect((await workspace.PUT(bad)).status).toBe(400);
  });
});

describe("checkout", () => {
  it("uses the server price only and binds the session to the logged-in user", async () => {
    const u = await newUser("a@example.com");
    expect((await checkout.POST(post({ price: "price_attacker", quantity: 100, amount: 1 }))).status).toBe(401);
    expect((await checkout.POST(post({ price: "price_attacker", quantity: 100 }, u.cookie))).status).toBe(200);
    const p = fake.checkoutParams[0]!;
    expect(p.mode).toBe("subscription");
    expect(p.line_items).toEqual([{ price: "price_test_pro", quantity: 1 }]);
    expect(p.client_reference_id).toBe(u.id);
    expect(p.customer).toBe((await getSubscription(u.id))!.stripe_customer_id);
    expect(p.success_url).toBe("https://app.test/account?checkout=success");
  });

  it("is disabled by the feature flag", async () => {
    const u = await newUser("a@example.com");
    process.env.CHECKOUT_ENABLED = "0";
    try {
      expect((await checkout.POST(post({}, u.cookie))).status).toBe(503);
    } finally {
      process.env.CHECKOUT_ENABLED = "1";
    }
  });

  it("refuses live keys unless the go-live gate is open", () => {
    setStripeForTests(null);
    const prev = process.env.STRIPE_SECRET_KEY;
    process.env.STRIPE_SECRET_KEY = "sk_live_not_a_real_key";
    try {
      expect(() => getStripe()).toThrow(BillingError);
    } finally {
      process.env.STRIPE_SECRET_KEY = prev;
      setStripeForTests(stripe);
    }
  });
});

describe("webhooks → access", () => {
  it("approved payment: the success page alone grants nothing; the verified webhook does", async () => {
    const u = await newUser("a@example.com");
    const customer = await subscribe(u, "sub_1");
    expect((await meOf(u.cookie)).pro).toBe(false); // user is back on ?checkout=success, no webhook yet
    const r = await deliver("checkout.session.completed", { id: "cs_test_1", object: "checkout.session", mode: "subscription", client_reference_id: u.id, customer, subscription: "sub_1" });
    expect(r).toEqual({ status: 200, body: "ok" });
    expect((await meOf(u.cookie)).pro).toBe(true);
  });

  it("checkout.session.completed for a customer that isn't the user's is not linked", async () => {
    const a = await newUser("a@example.com");
    const b = await newUser("b@example.com");
    await subscribe(a, "sub_a");
    // Attacker-shaped event: B's id as client_reference_id with A's subscription/customer.
    const custA = (await getSubscription(a.id))!.stripe_customer_id!;
    await deliver("checkout.session.completed", { id: "cs_x", mode: "subscription", client_reference_id: b.id, customer: custA, subscription: "sub_a" });
    expect((await meOf(b.cookie)).pro).toBe(false);
  });

  it("declined payment: incomplete subscription gives no access", async () => {
    const u = await newUser("a@example.com");
    await subscribe(u, "sub_1", "incomplete");
    await deliver("customer.subscription.created", { id: "sub_1" });
    expect((await meOf(u.cookie)).pro).toBe(false);
  });

  it("renewal extends access; renewal failure (past_due) pauses it; recovery restores it", async () => {
    const u = await newUser("a@example.com");
    await subscribe(u, "sub_1");
    await deliver("customer.subscription.created", { id: "sub_1" });
    const firstEnd = new Date((await getSubscription(u.id))!.current_period_end!).getTime();
    fake.subs.get("sub_1")!.items.data[0]!.current_period_end = now() + 60 * DAY;
    await deliver("invoice.paid", { id: "in_2", parent: { subscription_details: { subscription: "sub_1" } } });
    expect(new Date((await getSubscription(u.id))!.current_period_end!).getTime()).toBeGreaterThan(firstEnd);
    expect((await meOf(u.cookie)).pro).toBe(true);

    fake.subs.get("sub_1")!.status = "past_due";
    await deliver("invoice.payment_failed", { id: "in_3", subscription: "sub_1" }); // legacy shape also supported
    expect((await meOf(u.cookie)).pro).toBe(false);

    fake.subs.get("sub_1")!.status = "active";
    await deliver("invoice.paid", { id: "in_3", parent: { subscription_details: { subscription: "sub_1" } } });
    expect((await meOf(u.cookie)).pro).toBe(true);
  });

  it("cancellation: access continues until period end, then ends when Stripe deletes the subscription", async () => {
    const u = await newUser("a@example.com");
    await subscribe(u, "sub_1");
    await deliver("customer.subscription.created", { id: "sub_1" });
    fake.subs.get("sub_1")!.cancel_at_period_end = true;
    await deliver("customer.subscription.updated", { id: "sub_1" });
    const row = (await getSubscription(u.id))!;
    expect(row.cancel_at_period_end).toBe(true);
    expect(hasPro(row)).toBe(true);
    expect(hasPro(row, new Date(Date.now() + 31 * DAY * 1000))).toBe(false); // after period end
    fake.subs.get("sub_1")!.status = "canceled";
    await deliver("customer.subscription.deleted", { id: "sub_1" });
    expect((await meOf(u.cookie)).pro).toBe(false);
  });

  it("duplicate webhook is processed once", async () => {
    const u = await newUser("a@example.com");
    await subscribe(u, "sub_1");
    const e = signed("customer.subscription.created", { id: "sub_1" });
    expect(await handleWebhook(e.payload, e.sig, stripe)).toEqual({ status: 200, body: "ok" });
    expect(await handleWebhook(e.payload, e.sig, stripe)).toEqual({ status: 200, body: "duplicate" });
    const n = await (await getDb()).query("select id from stripe_events where id = $1", [e.id]);
    expect(n).toHaveLength(1);
  });

  it("invalid webhook: bad signature, tampered body or missing header are rejected and change nothing", async () => {
    const u = await newUser("a@example.com");
    await subscribe(u, "sub_1");
    const e = signed("customer.subscription.created", { id: "sub_1" });
    expect((await handleWebhook(e.payload.replace("sub_1", "sub_2"), e.sig, stripe)).status).toBe(400);
    const forged = real.webhooks.generateTestHeaderString({ payload: e.payload, secret: "whsec_wrong" });
    expect((await handleWebhook(e.payload, forged, stripe)).status).toBe(400);
    expect((await handleWebhook(e.payload, null, stripe)).status).toBe(400);
    expect((await meOf(u.cookie)).pro).toBe(false);
    // Through the HTTP route too.
    const res = await webhookRoute.POST(new Request("https://app.test/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": "t=1,v1=bad" }, body: e.payload }));
    expect(res.status).toBe(400);
  });

  it("out-of-order events converge to Stripe's current state", async () => {
    const u = await newUser("a@example.com");
    await subscribe(u, "sub_1");
    fake.subs.get("sub_1")!.status = "canceled"; // Stripe's truth now: canceled
    // The late "created" (stale payload says active) arrives AFTER "deleted".
    await deliver("customer.subscription.deleted", { id: "sub_1", status: "canceled" });
    await deliver("customer.subscription.created", { id: "sub_1", status: "active" });
    expect((await getSubscription(u.id))!.status).toBe("canceled");
    expect((await meOf(u.cookie)).pro).toBe(false);
  });

  it("refund and dispute policy: full refund or open dispute removes access; a won dispute restores it", async () => {
    const u = await newUser("a@example.com");
    const customer = await subscribe(u, "sub_1");
    await deliver("customer.subscription.created", { id: "sub_1" });
    fake.charges.set("ch_1", { id: "ch_1", customer, amount: 999, amount_refunded: 0 });

    await deliver("charge.refunded", { id: "ch_1", amount: 999, amount_refunded: 500 }); // partial: keeps access
    expect((await meOf(u.cookie)).pro).toBe(true);
    await deliver("charge.dispute.created", { id: "dp_1", charge: "ch_1", status: "needs_response" });
    expect((await meOf(u.cookie)).pro).toBe(false);
    await deliver("charge.dispute.closed", { id: "dp_1", charge: "ch_1", status: "won" });
    expect((await meOf(u.cookie)).pro).toBe(true);
    await deliver("charge.refunded", { id: "ch_1", amount: 999, amount_refunded: 999 });
    expect((await meOf(u.cookie)).pro).toBe(false);
  });

  it("a subscription on any other price never grants Pro", async () => {
    const u = await newUser("a@example.com");
    await subscribe(u, "sub_1");
    fake.subs.get("sub_1")!.items.data[0]!.price.id = "price_other";
    await deliver("customer.subscription.created", { id: "sub_1" });
    expect((await meOf(u.cookie)).pro).toBe(false);
  });

  it("portal opens only for a user with a Stripe customer", async () => {
    const u = await newUser("a@example.com");
    expect((await portal.POST(post({}, u.cookie))).status).toBe(404);
    await subscribe(u, "sub_1");
    const res = await portal.POST(post({}, u.cookie));
    expect(res.status).toBe(200);
  });
});
