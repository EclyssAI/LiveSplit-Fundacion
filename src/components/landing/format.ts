/** Date display helpers (no money here). Dates are ISO YYYY-MM-DD from the engine; parsed without time zones. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

function parts(iso: string | null): { y: number; m: string; d: number } | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return null;
  const m = MONTHS[Number(match[2]) - 1];
  if (!m) return null;
  return { y: Number(match[1]), m, d: Number(match[3]) };
}

/** "Nov 9" */
export function formatDay(iso: string | null): string {
  const p = parts(iso);
  return p ? `${p.m} ${p.d}` : "";
}

/** "Nov 9 – 18, 2026" (en dash with thin spaces), or "Nov 9, 2026" for a single day. */
export function formatPeriod(from: string | null, to: string | null): string {
  const a = parts(from);
  const b = parts(to) ?? a;
  if (!a || !b) return "";
  if (a.y === b.y && a.m === b.m && a.d === b.d) return `${a.m} ${a.d}, ${a.y}`;
  if (a.y === b.y && a.m === b.m) return `${a.m} ${a.d} – ${b.d}, ${a.y}`;
  if (a.y === b.y) return `${a.m} ${a.d} – ${b.m} ${b.d}, ${a.y}`;
  return `${a.m} ${a.d}, ${a.y} – ${b.m} ${b.d}, ${b.y}`;
}
