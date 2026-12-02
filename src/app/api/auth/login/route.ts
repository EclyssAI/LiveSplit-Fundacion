import { AuthError, authenticate, createSession, credentialsSchema, sessionCookie } from "@/server/auth";
import { accountsEnabled, json, readJsonBody } from "@/server/http";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  if (!accountsEnabled()) return json({ ok: false, error: "Accounts are not open yet." }, 503);
  const body = await readJsonBody(req, "login", 10);
  if (!body.ok) return body.res;
  const parsed = credentialsSchema.safeParse(body.raw);
  if (!parsed.success) return json({ ok: false, error: "Email or password is incorrect." }, 401);
  try {
    const user = await authenticate(parsed.data.email, parsed.data.password);
    const s = await createSession(user.id);
    return json({ ok: true, user }, 200, { "set-cookie": sessionCookie(s.token, s.expires) });
  } catch (e) {
    if (e instanceof AuthError) return json({ ok: false, error: e.message }, e.status);
    throw e;
  }
}
