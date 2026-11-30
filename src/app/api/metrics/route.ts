import type { EventName, MetricsResponse } from "@/contracts/api";
import { readRecords } from "@/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Local-only validation dashboard data. Disabled in production builds unless
 * LIVESPLIT_METRICS_TOKEN is set and supplied as a Bearer token.
 */
export async function GET(req: Request): Promise<Response> {
  const token = process.env.LIVESPLIT_METRICS_TOKEN;
  if (process.env.NODE_ENV === "production") {
    if (!token || req.headers.get("authorization") !== `Bearer ${token}`) {
      return new Response("Not found", { status: 404 });
    }
  }
  const events = await readRecords<{ name: EventName; sessionId: string }>("events");
  const interest = await readRecords<{ plan: string; sellerType: string; consigns: string }>("interest");
  const counts: Partial<Record<EventName, number>> = {};
  const sessions = new Map<EventName, Set<string>>();
  for (const e of events) {
    counts[e.name] = (counts[e.name] ?? 0) + 1;
    const s = sessions.get(e.name) ?? new Set<string>();
    s.add(e.sessionId);
    sessions.set(e.name, s);
  }
  const tally = (key: "plan" | "sellerType" | "consigns") =>
    interest.reduce<Record<string, number>>((acc, r) => ((acc[r[key]] = (acc[r[key]] ?? 0) + 1), acc), {});
  const body: MetricsResponse = {
    ok: true,
    counts,
    uniqueSessions: Object.fromEntries([...sessions.entries()].map(([k, v]) => [k, v.size])),
    interest: { total: interest.length, byPlan: tally("plan"), bySellerType: tally("sellerType"), consigns: tally("consigns") },
  };
  return Response.json(body, { headers: { "cache-control": "no-store" } });
}
