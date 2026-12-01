/** Display-only helpers for dates, counts and periods (no money maths). */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parts(iso: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** "2026-11-09" → "Nov 9, 2026" */
export function formatDate(iso: string | null | undefined, opts: { year?: boolean } = {}): string {
  if (!iso) return "No date";
  const p = parts(iso);
  if (!p) return iso;
  const [y, mo, d] = p;
  return `${MONTHS[mo - 1] ?? ""} ${d}${opts.year === false ? "" : `, ${y}`}`;
}

/** Period from a list of ISO dates: "Nov 9 – 15, 2026" (thin spaces around the en dash). */
export function formatPeriod(dates: readonly (string | null | undefined)[]): string | null {
  const valid = dates.filter((d): d is string => !!d && !!parts(d)).sort();
  const first = valid[0];
  const last = valid[valid.length - 1];
  if (!first || !last) return null;
  const a = parts(first)!;
  const b = parts(last)!;
  const T = " – ";
  if (first === last) return formatDate(first);
  if (a[0] === b[0] && a[1] === b[1]) return `${MONTHS[a[1] - 1]} ${a[2]}${T}${b[2]}, ${a[0]}`;
  if (a[0] === b[0]) return `${MONTHS[a[1] - 1]} ${a[2]}${T}${MONTHS[b[1] - 1]} ${b[2]}, ${a[0]}`;
  return `${formatDate(first)}${T}${formatDate(last)}`;
}

/** "1 refund" / "3 refunds" */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
}

/** Local date as YYYY-MM-DD. */
export function todayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "70/30" consignor first, from basis points. */
export function splitLabel(consignorBps: number): string {
  const c = consignorBps / 100;
  const s = 100 - c;
  const f = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0+$/, "").replace(/\.$/, ""));
  return `${f(c)}/${f(s)}`;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "2026-11-15" → "Sun" (UTC day; Whatnot weeks are Monday–Sunday UTC). */
export function weekdayOf(iso: string): string {
  const p = parts(iso);
  if (!p) return "";
  return WEEKDAYS[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()] ?? "";
}

/** Period from two ISO dates (either may be null): "Nov 9 – 15, 2026". */
export function formatRange(start: string | null | undefined, end: string | null | undefined): string {
  return formatPeriod([start, end]) ?? "No dates yet";
}

/** Rule start date for display: the engine's "from the beginning" sentinel reads as such. */
export function formatEffective(iso: string, inSentence = false): string {
  if (iso <= "2000-01-01") return inSentence ? "from the first sale" : "From the first sale";
  return inSentence ? `from ${formatDate(iso)}` : formatDate(iso);
}
