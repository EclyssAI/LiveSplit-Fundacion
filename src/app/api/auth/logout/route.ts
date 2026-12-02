import { clearedSessionCookie, destroySession, readSessionToken } from "@/server/auth";
import { accountsEnabled, json } from "@/server/http";
import { checkJsonSameOrigin } from "@/server/store";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  if (!accountsEnabled()) return json({ ok: false, error: "Accounts are not open yet." }, 503);
  const same = checkJsonSameOrigin(req);
  if (!same.ok) return json({ ok: false, error: same.error }, same.status);
  const token = readSessionToken(req);
  if (token) await destroySession(token);
  return json({ ok: true }, 200, { "set-cookie": clearedSessionCookie() });
}
