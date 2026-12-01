import { describe, it, expect } from "vitest";
import { QUOTA_KEYS, quotaMessage } from "../quota";
import en from "../../locales/en/translation.json";
import ar from "../../locales/ar/translation.json";
import sv from "../../locales/sv/translation.json";

const full = (what, max) => ({ response: { status: 409, data: { code: "QUOTA_EXCEEDED", what, max } } });
const lookup = (json, key) => key.split(".").reduce((o, k) => o?.[k], json);

describe("quotaMessage", () => {
  it("names the limit", () => {
    expect(quotaMessage(full("accounts", 50))).toContain("50");
  });

  it("has a message for an unknown kind", () => {
    expect(quotaMessage(full("projects", 10))).toContain("10");
  });

  it("is null for other errors", () => {
    expect(quotaMessage({ response: { status: 409, data: "Account already exists" } })).toBeNull();
    expect(quotaMessage({ response: { status: 400, data: { code: "QUOTA_EXCEEDED" } } })).toBeNull();
    expect(quotaMessage(new Error("network"))).toBeNull();
    expect(quotaMessage(undefined)).toBeNull();
  });

  it.each([["en", en], ["ar", ar], ["sv", sv]])("%s has every quota text", (_, json) => {
    for (const key of [...Object.values(QUOTA_KEYS), "quota.other"]) {
      expect(lookup(json, key), key).toMatch(/\{\{count\}\}/);
    }
  });
});