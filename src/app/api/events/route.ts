import { eventRequestSchema, type EventResponse } from "@/contracts/api";
import { appendRecord, checkJsonSameOrigin, clientKey, rateLimit, readBodyLimited } from "@/server/store";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  const json = (body: EventResponse, status = 200) => Response.json(body, { status });
  if (!rateLimit(`events:${clientKey(req)}`, 120, 60_000)) return json({ ok: false, error: "rate limited" }, 429);
  const same = checkJsonSameOrigin(req);
  if (!same.ok) return json({ ok: false, error: same.error }, same.status);
  const text = await readBodyLimited(req, 2_048);
  if (text === null) return json({ ok: false, error: "too large" }, 413);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ ok: false, error: "invalid json" }, 400);
  }
  const parsed = eventRequestSchema.safeParse(raw);
  if (!parsed.success) return json({ ok: false, error: "invalid event" }, 400);
  await appendRecord("events", { ...parsed.data, at: new Date().toISOString() });
  return json({ ok: true });
}
