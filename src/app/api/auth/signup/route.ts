import { AuthError, createSession, createUser, credentialsSchema, sessionCookie } from "@/server/auth";
import { accountsEnabled, json, readJsonBody } from "@/server/http";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  if (!accountsEnabled()) return json({ ok: false, error: "Accounts are not open yet." }, 503);
  const body = await readJsonBody(req, "signup", 5);
  if (!body.ok) return body.res;
  const parsed = credentialsSchema.safeParse(body.raw);
  if (!parsed.success) return json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check your email and password." }, 400);
  try {
    const user = await createUser(parsed.data.email, parsed.data.password);
    const s = await createSession(user.id);
    return json({ ok: true, user }, 201, { "set-cookie": sessionCookie(s.token, s.expires) });
  } catch (e) {
    if (e instanceof AuthError) return json({ ok: false, error: e.message }, e.status);
    throw e;
  }
}
