/**
 * Money primitives. All amounts are integer cents (USD). Never floats.
 * Percentages are integer basis points (1% = 100 bps, 100% = 10_000 bps).
 */
export type Cents = number;
export type Bps = number;

export const BPS_100 = 10_000;

export function isCents(n: unknown): n is Cents {
  return typeof n === "number" && Number.isSafeInteger(n);
}

/**
 * Parse a money string from a CSV cell into integer cents without going through floats.
 * Accepts "$1,234.56", "1234.5", "-$3.00", "($3.00)", "USD 3", "3.00 USD", "".
 * Returns null for empty cells, NaN marker (undefined) for unparseable input.
 */
export function parseMoney(input: string | number | null | undefined): Cents | null | undefined {
  if (input === null || input === undefined) return null;
  if (typeof input === "number") {
    if (!Number.isFinite(input)) return undefined;
    return parseMoney(input.toFixed(2));
  }
  let s = input.trim();
  if (s === "" || s === "-" || s === "—" || s.toLowerCase() === "n/a") return null;
  if (/^\(?\s*[-+]\s*\$?\s*[-+(]/.test(s)) return undefined; // "--5", "-$-5", "+-1": ambiguous sign
  let negative = false;
  if (s.startsWith("(") && s.endsWith(")")) {
    negative = true;
    s = s.slice(1, -1).trim();
  }
  s = s.replace(/usd/gi, "").replace(/us\$/gi, "").trim();
  if (s.startsWith("-")) {
    negative = !negative;
    s = s.slice(1).trim();
  } else if (s.startsWith("+")) {
    s = s.slice(1).trim();
  }
  s = s.replace(/^\$/, "").trim();
  if (s.startsWith("-")) {
    negative = !negative;
    s = s.slice(1).trim();
  }
  if (s.includes(",")) {
    // Commas are only accepted as US thousands separators ("1,234.56"). "12,50", "1.234,56", "1,2,3" are rejected
    // rather than silently misread.
    if (!/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) return undefined;
    s = s.replace(/,/g, "");
  }
  const m = /^(\d+)(?:\.(\d*))?$/.exec(s) ?? /^\.(\d+)()$/.exec(s);
  if (!m) return undefined;
  let whole: string;
  let frac: string;
  if (s.startsWith(".")) {
    whole = "0";
    frac = m[1] ?? "";
  } else {
    whole = m[1] ?? "0";
    frac = m[2] ?? "";
  }
  // Round half away from zero on the third decimal, using string digits only.
  const padded = (frac + "000").slice(0, 3);
  if (whole.length > 10) return undefined; // > $9,999,999,999: implausible for a seller report
  let cents = Number(whole) * 100 + Number(padded.slice(0, 2));
  if (Number(padded[2]) >= 5) cents += 1;
  if (!Number.isSafeInteger(cents)) return undefined;
  return negative ? -cents : cents;
}

/** Round (numerator / denominator) half away from zero, integers only. */
export function divRound(numerator: number, denominator: number): number {
  if (denominator === 0) throw new RangeError("division by zero");
  const sign = Math.sign(numerator) * Math.sign(denominator);
  const n = Math.abs(numerator);
  const d = Math.abs(denominator);
  const q = Math.floor(n / d);
  const r = n - q * d;
  const rounded = r * 2 >= d ? q + 1 : q;
  return sign < 0 ? -rounded : rounded;
}

/** Apply a basis-point rate to an amount in cents, rounding half away from zero. */
export function applyBps(amount: Cents, bps: Bps): Cents {
  if (!isCents(amount) || !Number.isInteger(bps)) throw new TypeError("applyBps expects integers");
  return divRound(amount * bps, BPS_100);
}

/** Convert a human percent like 60 or 7.5 into basis points (integers only). */
export function percentToBps(percent: number): Bps {
  return Math.round(percent * 100);
}

export function bpsToPercentString(bps: Bps): string {
  const p = bps / 100;
  return Number.isInteger(p) ? `${p}%` : `${p.toFixed(2).replace(/0+$/, "")}%`;
}

export function sum(values: readonly Cents[]): Cents {
  let total = 0;
  for (const v of values) total += v;
  return total;
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatMoney(cents: Cents): string {
  return usd.format(cents / 100);
}

/** Plain decimal string for exports: 1234 -> "12.34", -5 -> "-0.05". */
export function centsToDecimalString(cents: Cents): string {
  const neg = cents < 0;
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `${neg ? "-" : ""}${whole}.${frac}`;
}
