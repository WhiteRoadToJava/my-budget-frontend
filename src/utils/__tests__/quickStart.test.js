import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  QUICK_STEPS, doneCount, hiddenKey, quickStartSteps, readFlag, setFlag, showQuickStart,
} from "../guide/quickStart";

const memory = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); } };
};

describe("quickStartSteps", () => {
  it("has nothing done for a new user", () => {
    const steps = quickStartSteps({});
    expect(steps.map((s) => s.id)).toEqual(QUICK_STEPS.map((s) => s.id));
    expect(doneCount(steps)).toBe(0);
    expect(showQuickStart(steps, false)).toBe(true);
  });

  it("ticks each step from the data", () => {
    const steps = quickStartSteps({
      accounts: [{ id: "a" }], transactions: [{ id: "t" }], baseCurrency: "SEK", installed: true, guideSeen: true,
    });
    expect(doneCount(steps)).toBe(5);
    expect(showQuickStart(steps, false)).toBe(false);
  });

  it("does not count a reversal row as the first transaction", () => {
    const steps = quickStartSteps({ transactions: [{ id: "t", reversal: true }] });
    expect(steps.find((s) => s.id === "firstTransaction").done).toBe(false);
  });

  it("is hidden when the user hides it", () => {
    expect(showQuickStart(quickStartSteps({}), true)).toBe(false);
  });
});

describe("flags", () => {
  it("keeps a flag per user, whatever the case of the email", () => {
    const storage = memory();
    expect(readFlag(hiddenKey("A@B.c"), storage)).toBe(false);
    setFlag(hiddenKey("A@B.c"), storage);
    expect(readFlag(hiddenKey("a@b.c"), storage)).toBe(true);
    expect(readFlag(hiddenKey("other@b.c"), storage)).toBe(false);
  });

  it("does not throw when the storage does", () => {
    const broken = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); } };
    expect(readFlag("k", broken)).toBe(false);
    expect(() => setFlag("k", broken)).not.toThrow();
  });
});

describe("texts", () => {
  it.each(["ar", "en", "sv"])("every step is written in %s", (lang) => {
    const q = JSON.parse(readFileSync(new URL(`../../locales/${lang}/translation.json`, import.meta.url), "utf8")).quickStart;
    for (const key of ["title", "progress", "done", "hide"]) expect(q[key], key).toBeTruthy();
    for (const { id } of QUICK_STEPS) {
      expect(q.steps[id], id).toBeTruthy();
      expect(q.go[id], id).toBeTruthy();
    }
  });
});
