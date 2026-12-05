import { describe, it, expect } from "vitest";
import { formToRequest, LIMIT_KEYS, limitsToForm, parseLimit } from "../admin/limits";
import { isNearLimit } from "../admin/usage";

describe("a user's limits", () => {
  it("shows the own values, empty for the default", () => {
    expect(limitsToForm({ accounts: 150, debts: null })).toEqual({
      accounts: "150", categories: "", schedules: "", debts: "", projects: "", writesPerDay: "",
    });
    expect(Object.keys(limitsToForm())).toEqual(LIMIT_KEYS);
  });

  it("reads a field: empty is the default, a whole number up to 100000", () => {
    expect(parseLimit("")).toBeNull();
    expect(parseLimit("  ")).toBeNull();
    expect(parseLimit("150")).toBe(150);
    expect(parseLimit("0")).toBe(0);
    expect(parseLimit("100000")).toBe(100000);
    expect(parseLimit("100001")).toBeUndefined();
    expect(parseLimit("-3")).toBeUndefined();
    expect(parseLimit("2.5")).toBeUndefined();
    expect(parseLimit("abc")).toBeUndefined();
  });

  it("builds the request and names the wrong fields", () => {
    const form = { ...limitsToForm(), accounts: "150", writesPerDay: "x" };
    const { request, errors } = formToRequest(form);
    expect(errors).toEqual(["writesPerDay"]);
    expect(request.accounts).toBe(150);
    expect(request.debts).toBeNull();
  });

  it("marks the usage against the user's own limit", () => {
    expect(isNearLimit("accounts", 83)).toBe(true); // the default 50
    expect(isNearLimit("accounts", 83, 150)).toBe(false);
    expect(isNearLimit("accounts", 120, 150)).toBe(true);
  });
});