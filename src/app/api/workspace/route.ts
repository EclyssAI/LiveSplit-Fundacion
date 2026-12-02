import { workspaceSchema } from "@/core/schema";
import { getSessionUser } from "@/server/auth";
import { getSubscription, hasPro } from "@/server/billing";
import { getDb } from "@/server/db";
import { accountsEnabled, json } from "@/server/http";
import { checkJsonSameOrigin, readBodyLimited } from "@/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Pro-only workspace saved to the account. The user is ALWAYS taken from the session (never from input). */
async function guard(req: Request) {
  if (!accountsEnabled()) return { res: json({ ok: false, error: "Accounts are not open yet." }, 503) };
  const user = await getSessionUser(req);
  if (!user) return { res: json({ ok: false, error: "Log in first." }, 401) };
  if (!hasPro(await getSubscription(user.id))) return { res: json({ ok: false, error: "ShowSplit Pro is required." }, 402) };
  return { user };
}

export async function GET(req: Request): Promise<Response> {
  const g = await guard(req);
  if (!g.user) return g.res!;
  const rows = await (await getDb()).query<{ data: unknown; updated_at: string }>("select data, updated_at from workspaces where user_id = $1", [g.user.id]);
  return json({ ok: true, workspace: rows[0]?.data ?? null, updatedAt: rows[0]?.updated_at ?? null });
}

export async function PUT(req: Request): Promise<Response> {
  const g = await guard(req);
  if (!g.user) return g.res!;
  const same = checkJsonSameOrigin(req);
  if (!same.ok) return json({ ok: false, error: same.error }, same.status);
  const text = await readBodyLimited(req, 4 * 1024 * 1024);
  if (text === null) return json({ ok: false, error: "Workspace is too large (4 MB max)." }, 413);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ ok: false, error: "Invalid JSON." }, 400);
  }
  const parsed = workspaceSchema.safeParse(raw);
  if (!parsed.success) return json({ ok: false, error: "That workspace isn't valid." }, 400);
  await (await getDb()).query(
    "insert into workspaces (user_id, data, updated_at) values ($1, $2, now()) on conflict (user_id) do update set data = excluded.data, updated_at = now()",
    [g.user.id, JSON.stringify(parsed.data)],
  );
  return json({ ok: true });
}
