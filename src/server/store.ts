import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Prototype persistence: append-only JSONL files in ./.data (git-ignored).
 * Swap for Neon (see docs/architecture/DATA_MODEL.md) before any public deployment:
 * serverless filesystems are ephemeral.
 */
const DATA_DIR = process.env.LIVESPLIT_DATA_DIR ?? path.join(process.cwd(), ".data");

export async function appendRecord(file: "interest" | "events", record: object): Promise<void> {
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

export function clientKey(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
