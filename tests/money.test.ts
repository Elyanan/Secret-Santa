import { describe, expect, it } from "vitest";
import { formatETB, lineTotal, toMajor, toMinor } from "@/lib/money";

describe("money utilities", () => {
  it("converts major to minor units with rounding", () => {
    expect(toMinor(249.5)).toBe(24950);
    expect(toMinor(10)).toBe(1000);
    expect(toMinor(0.01)).toBe(1);
  });

  it("converts minor to major units", () => {
    expect(toMajor(24950)).toBe(249.5);
    expect(toMajor(1000)).toBe(10);
  });

  it("round-trips without floating point drift", () => {
    // 0.1 + 0.2 style problems must not appear in totals.
    const a = toMinor(0.1);
    const b = toMinor(0.2);
    expect(a + b).toBe(30);
    expect(toMajor(a + b)).toBeCloseTo(0.3, 10);
  });

  it("computes line totals in minor units", () => {
    expect(lineTotal(24950, 3)).toBe(74850);
    expect(lineTotal(18000, 2)).toBe(36000);
  });

  it("formats ETB prices", () => {
    expect(formatETB(24950)).toBe("ETB 249.50");
    expect(formatETB(100000)).toBe("ETB 1,000.00");
    expect(formatETB(100000, { withDecimals: false })).toBe("ETB 1,000");
  });
});
