import { describe, expect, it } from "vitest";
import { cellText, isFutureDay, localDateTime, parseAmount, parseDate } from "../values";

describe("parseAmount", () => {
  it("reads the usual ways of writing a number", () => {
    expect(parseAmount("12.50")).toBe(12.5);
    expect(parseAmount("12,50")).toBe(12.5);
    expect(parseAmount("1 234,56")).toBe(1234.56);
    expect(parseAmount("1,234.56")).toBe(1234.56);
    expect(parseAmount("1.234,56")).toBe(1234.56);
    expect(parseAmount("1.234.567")).toBe(1234567);
    expect(parseAmount(42)).toBe(42);
  });
  it("knows minus in every form", () => {
    expect(parseAmount("-12")).toBe(-12);
    expect(parseAmount("'-12,5")).toBe(-12.5);
    expect(parseAmount("(30)")).toBe(-30);
    expect(parseAmount("30-")).toBe(-30);
    expect(parseAmount("−12")).toBe(-12);
  });
  it("drops currency signs and reads Arabic digits", () => {
    expect(parseAmount("SEK 12,50")).toBe(12.5);
    expect(parseAmount("$ 1,200")).toBe(1200);
    expect(parseAmount("١٢٣٫٥")).toBe(123.5);
  });
  it("uses the file's decimal sign for 1,234", () => {
    expect(parseAmount("1,234")).toBe(1234);
    expect(parseAmount("1,234", ",")).toBe(1.234);
  });
  it("gives null for no number", () => {
    expect(parseAmount("")).toBeNull();
    expect(parseAmount("abc")).toBeNull();
    expect(parseAmount(null)).toBeNull();
  });
});

describe("parseDate", () => {
  it("reads year-first and day-first dates", () => {
    expect(localDateTime(parseDate("2026-12-04 15:27"))).toBe("2026-12-04T15:27:00");
    expect(localDateTime(parseDate("2026-12-04"))).toBe("2026-12-04T12:00:00");
    expect(localDateTime(parseDate("04/12/2026"))).toBe("2026-12-04T12:00:00");
    expect(localDateTime(parseDate("4.12.26"))).toBe("2026-12-04T12:00:00");
    expect(localDateTime(parseDate("٠٤/١٢/٢٠٢٦"))).toBe("2026-12-04T12:00:00");
  });
  it("reads Excel dates", () => {
    expect(localDateTime(parseDate(new Date(Date.UTC(2026, 11, 4))))).toBe("2026-12-04T12:00:00");
    expect(localDateTime(parseDate(46360))).toBe("2026-12-04T12:00:00");
  });
  it("refuses dates that do not exist", () => {
    expect(parseDate("31/02/2026")).toBeNull();
    expect(parseDate("2026-13-01")).toBeNull();
    expect(parseDate("tomorrow")).toBeNull();
    expect(parseDate(5)).toBeNull();
  });
});

describe("isFutureDay", () => {
  it("compares days, not times", () => {
    const now = new Date(2026, 11, 8, 9, 0);
    expect(isFutureDay(new Date(2026, 11, 8, 23, 0), now)).toBe(false);
    expect(isFutureDay(new Date(2026, 11, 9, 0, 1), now)).toBe(true);
  });
});

describe("cellText", () => {
  it("writes any cell as text", () => {
    expect(cellText(null)).toBe("");
    expect(cellText(" a ")).toBe("a");
    expect(cellText(12)).toBe("12");
  });
});
