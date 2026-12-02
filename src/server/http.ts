/** Shared guards for account/billing routes. */
import { isDbConfigured } from "./db";
import { checkJsonSameOrigin, clientKey, rateLimit, readBodyLimited } from "./store";

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });

/** Accounts exist only when explicitly enabled and a database is configured. */
export function accountsEnabled(): boolean {
  return process.env.ACCOUNTS_ENABLED === "1" && isDbConfigured();
}

/** Same-origin JSON body with a size cap and a per-IP rate limit. */
export async function readJsonBody(req: Request, bucket: string, limit: number): Promise<{ ok: true; raw: unknown } | { ok: false; res: Response }> {
  if (!rateLimit(`${bucket}:${clientKey(req)}`, limit, 60_000)) return { ok: false, res: json({ ok: false, error: "Too many attempts. Try again in a minute." }, 429) };
  const same = checkJsonSameOrigin(req);
  if (!same.ok) return { ok: false, res: json({ ok: false, error: same.error }, same.status) };
  const text = await readBodyLimited(req, 8_192);
  if (text === null) return { ok: false, res: json({ ok: false, error: "Request too large." }, 413) };
  try {
    return { ok: true, raw: text ? JSON.parse(text) : {} };
  } catch {
    return { ok: false, res: json({ ok: false, error: "Invalid JSON." }, 400) };
  }
}
