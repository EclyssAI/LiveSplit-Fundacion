import { getSessionUser } from "@/server/auth";
import { billingConfig, getSubscription, hasPro } from "@/server/billing";
import { accountsEnabled, json } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  if (!accountsEnabled()) return json({ ok: true, accounts: false, checkout: false, user: null });
  const user = await getSessionUser(req);
  const checkout = billingConfig().checkoutEnabled;
  if (!user) return json({ ok: true, accounts: true, checkout, user: null });
  const sub = await getSubscription(user.id);
  return json({
    ok: true,
    accounts: true,
    checkout,
    user,
    pro: hasPro(sub),
    subscription: sub
      ? { status: sub.status, currentPeriodEnd: sub.current_period_end, cancelAtPeriodEnd: sub.cancel_at_period_end, hold: sub.access_hold, hasCustomer: !!sub.stripe_customer_id }
      : null,
  });
}
