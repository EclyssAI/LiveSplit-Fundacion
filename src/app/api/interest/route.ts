import { interestRequestSchema, type InterestResponse } from "@/contracts/api";
import { appendRecord, checkJsonSameOrigin, clientKey, rateLimit, readBodyLimited, readRecords } from "@/server/store";

export const runtime = "nodejs";

const MAX_BODY = 4_096;

export async function POST(req: Request): Promise<Response> {
  const json = (body: InterestResponse, status = 200) => Response.json(body, { status });
  if (!rateLimit(`interest:${clientKey(req)}`, 5, 60_000)) {
    return json({ ok: false, error: "Too many requests. Try again in a minute." }, 429);
  }
  const same = checkJsonSameOrigin(req);
  if (!same.ok) return json({ ok: false, error: same.error }, same.status);
  const text = await readBodyLimited(req, MAX_BODY);
  if (text === null) return json({ ok: false, error: "Request too large." }, 413);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ ok: false, error: "Invalid JSON." }, 400);
  }
  const parsed = interestRequestSchema.safeParse(raw);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path.join(".") ?? "form";
    const msg = field === "email" ? "Enter a valid email address." : `Please check the ${field} field.`;
    return json({ ok: false, error: msg }, 400);
  }
  const { website, ...data } = parsed.data;
  // Honeypot filled → pretend success, store nothing.
  if (website) return json({ ok: true, position: 0 });

  const existing = await readRecords<{ email: string }>("interest");
  const already = existing.findIndex((r) => r.email === data.email);
  if (already >= 0) return json({ ok: true, position: already + 1 });
  await appendRecord("interest", { ...data, createdAt: new Date().toISOString() });
  return json({ ok: true, position: existing.length + 1 });
}
