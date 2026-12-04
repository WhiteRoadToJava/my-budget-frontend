import { describe, it, expect } from "vitest";
import {
  buildCategoryDetail, buildReport, groupAmount, groupMonthly, groupRows, periodLabel, periodRange,
  reportFileName, trendRange,
} from "../reports/report";

const today = new Date(2026, 11, 4, 12, 0); // 4 Dec 2026
const row = (type, amount, createdAt, extra = {}) => ({
  id: `${type}-${amount}-${createdAt}`, type, amount, createdAt, currency: "SEK", category: "1", ...extra,
});

const food = [
  row("expense", 100, "2026-12-01T10:00:00"),
  row("expense", 50, "2026-12-03T10:00:00"),
  row("expense", 80, "2026-11-03T10:00:00"), // in the period before (1–4 Nov)
  row("expense", 30, "2026-12-02T10:00:00", { reversal: true }), // a cancellation taken back
  row("expense", 999, "2026-12-02T10:00:00", { category: "2" }), // another category
  row("expense", 40, "2026-12-02T10:00:00", { currency: "USD" }), // another currency
  row("incomse", 500, "2026-12-02T10:00:00"), // income category 1 is another group
];

describe("one category of the report", () => {
  it("keeps the rows of the group on its side only", () => {
    const rows = groupRows(food, "expense:1", false);
    expect(rows.map((t) => t.amount)).toEqual([100, 50, 80, 30, 40]);
    expect(groupRows(food, "incomse:1", true).map((t) => t.amount)).toEqual([500]);
  });

  it("takes the reversals back from the amount", () => {
    expect(groupAmount([food[0], food[1], food[3]])).toBe(120);
  });

  it("shows the 12 months that end with the period", () => {
    const trend = trendRange(periodRange("thisMonth", today));
    expect(trend.from).toEqual(new Date(2026, 0, 1));
    expect(trend.to).toEqual(new Date(2027, 0, 1));
    const months = groupMonthly(groupRows(food, "expense:1", false).filter((t) => t.currency === "SEK"), trend, false);
    expect(months).toHaveLength(12);
    expect(months[10]).toEqual({ key: "2026-11", in: 0, out: 80 });
    expect(months[11]).toEqual({ key: "2026-12", in: 0, out: 120 });
  });

  it("builds the page: rows newest first, the period before and the change", () => {
    const detail = buildCategoryDetail(food, "SEK", periodRange("thisMonth", today), "expense:1", false);
    expect(detail.rows.map((t) => t.createdAt)).toEqual([
      "2026-12-03T10:00:00", "2026-12-02T10:00:00", "2026-12-01T10:00:00",
    ]);
    expect(detail.amount).toBe(120);
    expect(detail.previous).toBe(80);
    expect(detail.change).toBe(50);
    expect(detail.monthly[11].out).toBe(120);
  });
});



describe("report export", () => {
  it("names the period and the file with the last day included", () => {
    const range = periodRange("thisMonth", today); // 1 Dec up to (not including) 5 Dec
    expect(periodLabel(range)).toBe("1 Dec 2026 – 4 Dec 2026");
    expect(reportFileName(range, "SEK")).toBe("mybudget-report-2026-12-01-2026-12-04-SEK.csv");
  });

  it("gives the report's rows for the CSV", () => {
    const report = buildReport(food, "SEK", periodRange("thisMonth", today));
    expect(report.rows).toHaveLength(report.count);
  });
});