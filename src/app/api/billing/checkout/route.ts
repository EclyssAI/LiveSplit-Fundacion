import { getSessionUser } from "@/server/auth";
import { BillingError, createCheckout } from "@/server/billing";
import { accountsEnabled, json, readJsonBody } from "@/server/http";

export const runtime = "nodejs";

/** Body is ignored on purpose: price and quantity are decided by the server. */
export async function POST(req: Request): Promise<Response> {
  if (!accountsEnabled()) return json({ ok: false, error: "Accounts are not open yet." }, 503);
  const body = await readJsonBody(req, "checkout", 5);
  if (!body.ok) return body.res;
  const user = await getSessionUser(req);
  if (!user) return json({ ok: false, error: "Log in first." }, 401);
  try {
    return json({ ok: true, url: await createCheckout(user) });
  } catch (e) {
    if (e instanceof BillingError) return json({ ok: false, error: e.message }, e.status);
    throw e;
  }
}
