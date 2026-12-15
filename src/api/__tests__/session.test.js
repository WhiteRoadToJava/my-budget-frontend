import { describe, it, expect, vi } from "vitest";
import { clearAccessToken, getAccessToken, setAccessToken, takeLegacyToken, withRefreshLock } from "../session";

const memory = (start = {}) => {
  const data = new Map(Object.entries(start));
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
};

describe("the access token", () => {
  it("lives in memory only", () => {
    setAccessToken("abc");
    expect(getAccessToken()).toBe("abc");
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
    setAccessToken(undefined);
    expect(getAccessToken()).toBeNull();
  });

  it("takes the old version's token out of localStorage once", () => {
    const storage = memory({ token: "old" });
    expect(takeLegacyToken(storage)).toBe("old");
    expect(storage.getItem("token")).toBeNull();
    expect(takeLegacyToken(storage)).toBeNull();
  });

  it("refreshes under a lock shared by the tabs when the browser has one", async () => {
    const request = vi.fn((name, fn) => fn());
    await expect(withRefreshLock(async () => "token", { request })).resolves.toBe("token");
    expect(request).toHaveBeenCalledWith("mybudget-refresh", expect.any(Function));
    await expect(withRefreshLock(async () => "token", undefined)).resolves.toBe("token");
  });
});