import { describe, it, expect } from "vitest";
import { forgetUser, rememberUser, userWhenOffline } from "../pwa/offlineAuth";
import { installBannerFor, isIos } from "../pwa/install";

const memory = () => {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
};

describe("opening the app offline", () => {
  it("keeps the last user when the server could not be reached", () => {
    const storage = memory();
    rememberUser({ jwtToken: "secret", username: "sara@mail.se", roles: ["USER"] }, storage);
    // the token is not kept twice
    expect(storage.getItem("authUser")).not.toContain("secret");
    expect(userWhenOffline(new Error("Network Error"), storage)).toEqual({ username: "sara@mail.se", roles: ["USER"] });
  });

  it("signs out when the server answered (the token is no longer good)", () => {
    const storage = memory();
    rememberUser({ username: "sara@mail.se" }, storage);
    expect(userWhenOffline({ response: { status: 401 } }, storage)).toBeNull();
    expect(userWhenOffline({ response: { status: 403 } }, storage)).toBeNull();
  });

   it("needs a remembered user (the token is never kept on the device)", () => {
    const storage = memory();
    expect(userWhenOffline(new Error("Network Error"), storage)).toBeNull();
    rememberUser({ username: "a" }, storage);
    forgetUser(storage);
    expect(userWhenOffline(new Error("Network Error"), storage)).toBeNull();
  });
});

describe("the install banner", () => {
  it("shows the button where the browser can install", () => {
    expect(installBannerFor({ canPrompt: true, ios: false, standalone: false, dismissed: false })).toBe("prompt");
  });

  it("shows the Share-menu steps on an iPhone", () => {
    expect(isIos("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe(true);
    expect(installBannerFor({ canPrompt: false, ios: true, standalone: false, dismissed: false })).toBe("ios");
  });

  it("hides when installed, dismissed or not possible", () => {
    expect(installBannerFor({ canPrompt: true, ios: false, standalone: true, dismissed: false })).toBeNull();
    expect(installBannerFor({ canPrompt: true, ios: false, standalone: false, dismissed: true })).toBeNull();
    expect(installBannerFor({ canPrompt: false, ios: false, standalone: false, dismissed: false })).toBeNull();
  });
});

describe("download the app", () => {
  it("knows Facebook's and Instagram's own browsers", async () => {
    const { isInAppBrowser } = await import("../pwa/install");
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 14) [FB_IAB/FB4A;FBAV/440.0.0]")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone) Instagram 300.0")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36")).toBe(false);
  });

  it("picks what the box shows", async () => {
    const { installState } = await import("../pwa/install");
    expect(installState({ standalone: true, inApp: true, canPrompt: true, ios: true })).toBe("installed");
    expect(installState({ inApp: true, canPrompt: true })).toBe("inapp");
    expect(installState({ canPrompt: true, ios: true })).toBe("prompt");
    expect(installState({ ios: true })).toBe("ios");
    expect(installState({})).toBe("manual");
  });
});
