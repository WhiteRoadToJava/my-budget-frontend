import { describe, it, expect } from "vitest";
import { isNearLimit, USAGE_COLUMNS, USAGE_LIMITS } from "../admin/usage";

describe("isNearLimit", () => {
  it("marks 80% of a limit and more", () => {
    expect(isNearLimit("accounts", 39)).toBe(false);
    expect(isNearLimit("accounts", 40)).toBe(true);
    expect(isNearLimit("debts", 200)).toBe(true);
  });

  it("never marks a column without a limit", () => {
    expect(isNearLimit("transactions", 99999)).toBe(false);
    expect(isNearLimit("total", 99999)).toBe(false);
  });

  it("has a column for every limit", () => {
    for (const column of Object.keys(USAGE_LIMITS)) expect(USAGE_COLUMNS).toContain(column);
  });
});