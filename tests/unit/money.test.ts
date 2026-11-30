import { describe, expect, it } from "vitest";
import { applyBps, centsToDecimalString, divRound, formatMoney, parseMoney, percentToBps } from "@/core/money";

describe("parseMoney", () => {
  it.each([
    ["$1,234.56", 123456],
    ["1234.5", 123450],
    ["12", 1200],
    ["-$3.00", -300],
    ["$-3.00", -300],
    ["($3.00)", -300],
    ["USD 3.10", 310],
    ["3.10 USD", 310],
    [".5", 50],
    ["0.005", 1],
    ["0.004", 0],
    ["19.999", 2000],
    ["+4.20", 420],
  ])("parses %s -> %i cents", (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });

  it("returns null for empty cells", () => {
    for (const s of ["", "  ", "-", "N/A"]) expect(parseMoney(s)).toBeNull();
    expect(parseMoney(null)).toBeNull();
  });

  it("returns undefined for garbage", () => {
    for (const s of ["abc", "1.2.3", "$$5", "12,34,5x", "=SUM(A1)"]) expect(parseMoney(s)).toBeUndefined();
  });

  it("never uses float arithmetic: 0.1 + 0.2 style sums stay exact", () => {
    const total = ["0.10", "0.20"].map((s) => parseMoney(s)!).reduce((a, b) => a + b, 0);
    expect(total).toBe(30);
  });
});

describe("rounding helpers", () => {
  it("divRound rounds half away from zero", () => {
    expect(divRound(5, 2)).toBe(3);
    expect(divRound(-5, 2)).toBe(-3);
    expect(divRound(4, 3)).toBe(1);
    expect(() => divRound(1, 0)).toThrow();
  });
  it("applyBps", () => {
    expect(applyBps(7600, 6000)).toBe(4560);
    expect(applyBps(1, 5000)).toBe(1); // half cent rounds up
    expect(applyBps(999, 290)).toBe(29); // 28.971
    expect(percentToBps(7.5)).toBe(750);
  });
  it("formats", () => {
    expect(formatMoney(123456)).toBe("$1,234.56");
    expect(formatMoney(-500)).toBe("-$5.00");
    expect(centsToDecimalString(-5)).toBe("-0.05");
    expect(centsToDecimalString(100000)).toBe("1000.00");
  });
});
