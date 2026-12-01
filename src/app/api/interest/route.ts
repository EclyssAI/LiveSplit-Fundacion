import { interestDeleteSchema, interestRequestSchema, type InterestResponse } from "@/contracts/api";
import { appendRecord, checkJsonSameOrigin, clientKey, rateLimit, readBodyLimited, readRecords, rewriteRecords } from "@/server/store";

export const runtime = "nodejs";

const MAX_BODY = 4_096;
/** Collection stays CLOSED unless the owner opens it with durable storage (LIVESPLIT_INTEREST_OPEN=1). */
const OPEN = process.env.LIVESPLIT_INTEREST_OPEN === "1";

type Json = InterestResponse | { ok: true; deleted: boolean };

async function readJson(req: Request): Promise<{ ok: true; raw: unknown } | { ok: false; res: Response }> {
  const json = (body: Json, status: number) => ({ ok: false as const, res: Response.json(body, { status }) });
  if (!rateLimit(`interest:${clientKey(req)}`, 5, 60_000)) return json({ ok: false, error: "Too many requests. Try again in a minute." }, 429);
  const same = checkJsonSameOrigin(req);
  if (!same.ok) return json({ ok: false, error: same.error }, same.status);
  const text = await readBodyLimited(req, MAX_BODY);
  if (text === null) return json({ ok: false, error: "Request too large." }, 413);
  try {
    return { ok: true, raw: JSON.parse(text) };
  } catch {
    return json({ ok: false, error: "Invalid JSON." }, 400);
  }
}

const closed = () => Response.json({ ok: false, error: "The early-access list isn't open yet." } satisfies InterestResponse, { status: 503 });

export async function POST(req: Request): Promise<Response> {
  if (!OPEN) return closed();
  const body = await readJson(req);
  if (!body.ok) return body.res;
  const parsed = interestRequestSchema.safeParse(body.raw);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path.join(".") ?? "form";
    const msg = field === "email" ? "Enter a valid email address." : `Please answer the ${field} question.`;
    return Response.json({ ok: false, error: msg } satisfies InterestResponse, { status: 400 });
  }
  const { website, ...data } = parsed.data;
  if (website) return Response.json({ ok: true, position: 0 } satisfies InterestResponse);
  const existing = await readRecords<{ email: string }>("interest");
  const already = existing.findIndex((r) => r.email === data.email);
  if (already >= 0) return Response.json({ ok: true, position: already + 1 } satisfies InterestResponse);
  await appendRecord("interest", { ...data, createdAt: new Date().toISOString() });
  return Response.json({ ok: true, position: existing.length + 1 } satisfies InterestResponse);
}

/** Privacy: remove an email from the list. Same answer whether or not it existed (no enumeration). */
export async function DELETE(req: Request): Promise<Response> {
  if (!OPEN) return closed();
  const body = await readJson(req);
  if (!body.ok) return body.res;
  const parsed = interestDeleteSchema.safeParse(body.raw);
  if (!parsed.success) return Response.json({ ok: false, error: "Enter a valid email address." } satisfies InterestResponse, { status: 400 });
  const existing = await readRecords<{ email: string }>("interest");
  await rewriteRecords("interest", existing.filter((r) => r.email !== parsed.data.email));
  return Response.json({ ok: true, deleted: true });
}
