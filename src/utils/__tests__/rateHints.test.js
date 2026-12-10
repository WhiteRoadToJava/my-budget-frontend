import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { convert, equation, formatChange, summary, withChanges } from "../exchange/rateHints";

describe("convert", () => {
  it("gives the amount at the rate, in cents", () => {
    expect(convert(100, 13000)).toBe(1300000);
    expect(convert("10.5", "0.09434")).toBe(0.99);
  });

  it("gives nothing without an amount or a rate", () => {
    expect(convert("", 2)).toBeNull();
    expect(convert(10, 0)).toBeNull();
    expect(convert(-1, 2)).toBeNull();
    expect(convert(undefined, undefined)).toBeNull();
  });
});

describe("equation", () => {
  it("keeps the rate in reading order", () => {
    expect(equation("USD", "13000", "SYP")).toBe("\u20661 USD = 13000 SYP\u2069");
  });
});

describe("history", () => {
  const days = [
    { day: "2026-12-01", rate: 12500 },
    { day: "2026-12-03", rate: 13000 },
    { day: "2026-12-08", rate: 13000 },
  ];

  it("gives each day its change from the day before, newest first", () => {
    const rows = withChanges(days);
    expect(rows.map((r) => r.day)).toEqual(["2026-12-08", "2026-12-03", "2026-12-01"]);
    expect(rows[0].change).toBe(0);
    expect(rows[1].change).toBeCloseTo(0.04);
    expect(rows[2].change).toBeNull();
    expect(withChanges([])).toEqual([]);
  });

  it("writes the change with its sign", () => {
    expect(formatChange(0.04, "en")).toBe("\u2066+4.0%\u2069");
    expect(formatChange(-0.0123, "en")).toBe("\u2066−1.2%\u2069");
    expect(formatChange(0.0001, "en")).toBe("\u20660%\u2069");
    expect(formatChange(null)).toBe("");
  });

  it("knows the lowest, highest and last rate", () => {
    expect(summary(days)).toEqual({ low: 12500, high: 13000, last: 13000 });
    expect(summary([])).toBeNull();
  });
});

describe("texts", () => {
  it.each(["ar", "en", "sv"])("are written in %s", (lang) => {
    const r = JSON.parse(readFileSync(new URL(`../../locales/${lang}/translation.json`, import.meta.url), "utf8")).exchangeRates;
    for (const key of ["lastRate", "useIt", "showHistory", "historyError", "noHistory", "historyRange", "lowest", "highest", "day", "change"]) {
      expect(r[key], key).toBeTruthy();
    }
  });
});
