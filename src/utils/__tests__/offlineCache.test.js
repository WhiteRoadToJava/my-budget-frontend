import { describe, it, expect, vi } from "vitest";

// the module saves in IndexedDB, which the tests do not have
vi.mock("idb-keyval", () => ({ get: vi.fn(), set: vi.fn(), del: vi.fn() }));

const { cacheOwner, isOtherUser, lastUpdatedOf, lastUpdatedParts, shouldKeep } = await import("../pwa/offlineCache");

const storageWith = (value) => ({ getItem: () => value });

describe("the data saved for offline", () => {
  it("keeps loaded data, not the admin's or what failed", () => {
    expect(shouldKeep({ queryKey: ["accounts"], state: { status: "success" } })).toBe(true);
    expect(shouldKeep({ queryKey: ["admin", "usage"], state: { status: "success" } })).toBe(false);
    expect(shouldKeep({ queryKey: ["transactions"], state: { status: "error" } })).toBe(false);
  });

  it("belongs to the remembered user", () => {
    expect(cacheOwner(storageWith(JSON.stringify({ username: "sara@mail.se" })))).toBe("sara@mail.se");
    expect(cacheOwner(storageWith(null))).toBe("");
    expect(cacheOwner(storageWith("{broken"))).toBe("");
  });

  it("is removed only for another user", () => {
    expect(isOtherUser("sara@mail.se", "ali@mail.se")).toBe(true);
    // the same user again (the token had expired): the data stays
    expect(isOtherUser("sara@mail.se", "sara@mail.se")).toBe(false);
    expect(isOtherUser("", "ali@mail.se")).toBe(false);
  });

  it("knows when the newest data was loaded", () => {
    expect(lastUpdatedOf([{ state: { dataUpdatedAt: 5 } }, { state: { dataUpdatedAt: 9 } }, { state: {} }])).toBe(9);
    expect(lastUpdatedOf([])).toBeNull();
    const now = new Date(2026, 11, 6, 12, 0);
    expect(lastUpdatedParts(new Date(2026, 11, 6, 9, 5).getTime(), now).day).toBe("today");
    expect(lastUpdatedParts(new Date(2026, 11, 5, 20, 0).getTime(), now).day).toBe("yesterday");
    expect(lastUpdatedParts(new Date(2026, 11, 1, 8, 0).getTime(), now).day).toBe("date");
    expect(lastUpdatedParts(null, now)).toBeNull();
  });
});
