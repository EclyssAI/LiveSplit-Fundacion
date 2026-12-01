import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Prototype persistence: append-only JSONL files in ./.data (git-ignored).
 * Swap for Neon (see docs/architecture/DATA_MODEL.md) before any public deployment:
 * serverless filesystems are ephemeral.
 */
const DATA_DIR = process.env.LIVESPLIT_DATA_DIR ?? path.join(process.cwd(), ".data");

/** On Vercel the filesystem is read-only/ephemeral: without approved durable storage nothing is stored. */
export const STORAGE_AVAILABLE = !(process.env.VERCEL === "1" && !process.env.LIVESPLIT_DATA_DIR);

export async function appendRecord(file: "interest" | "events", record: object): Promise<void> {
  if (!STORAGE_AVAILABLE) return;
  await mkdir(DATA_DIR, { recursive: true });
  await appendFile(path.join(DATA_DIR, `${file}.jsonl`), JSON.stringify(record) + "\n", "utf8");
}

export async function readRecords<T>(file: "interest" | "events"): Promise<T[]> {
  try {
    const raw = await readFile(path.join(DATA_DIR, `${file}.jsonl`), "utf8");
    return raw
      .split("\n")
      .filter(Boolean)
      .flatMap((l) => {
        try {
          return [JSON.parse(l) as T];
        } catch {
          return [];
        }
      });
  } catch {
    return [];
  }
}

/** Tiny fixed-window rate limiter (per process). Enough for a local prototype. */
const buckets = new Map<string, { count: number; reset: number }>();
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count++;
  return b.count <= limit;
}

/**
 * Client key for rate limiting. Behind Vercel the platform sets `x-real-ip`/`x-vercel-forwarded-for`
 * (not client-controlled); `x-forwarded-for` is only trusted when LIVESPLIT_TRUST_XFF=1 (local dev proxy).
 * Without a trusted header every request shares one bucket — strict, never spoofable.
 */
export function clientKey(req: Request): string {
  // Only trust platform headers when actually running on Vercel (elsewhere a client can send them).
  const platform = process.env.VERCEL === "1" ? (req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-real-ip")) : null;
  if (platform) return platform.split(",")[0]!.trim();
  if (process.env.LIVESPLIT_TRUST_XFF === "1") return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return "local";
}

/**
 * Read a request body with a hard byte cap, aborting the stream as soon as it's exceeded
 * (never buffers a 200 MB body). Returns null when too large.
 */
export async function readBodyLimited(req: Request, maxBytes: number): Promise<string | null> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return null;
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/** Same-origin JSON only: blocks cross-site form/text posts (CSRF-style spam). */
export function checkJsonSameOrigin(req: Request): { ok: true } | { ok: false; status: number; error: string } {
  const ct = req.headers.get("content-type") ?? "";
  if (!/^application\/json\b/i.test(ct)) return { ok: false, status: 415, error: "Send JSON." };
  const origin = req.headers.get("origin");
  if (origin) {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    try {
      if (!host || new URL(origin).host !== host) return { ok: false, status: 403, error: "Cross-site request blocked." };
    } catch {
      return { ok: false, status: 403, error: "Cross-site request blocked." };
    }
  }
  return { ok: true };
}

export async function rewriteRecords(file: "interest" | "events", records: object[]): Promise<void> {
  const { writeFile } = await import("node:fs/promises");
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(path.join(DATA_DIR, `${file}.jsonl`), records.map((r) => JSON.stringify(r)).join("\n") + (records.length ? "\n" : ""), "utf8");
}
