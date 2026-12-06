import { describe, it, expect } from "vitest";
import { keyToBytes, pushSupport } from "../pwa/push";

const browser = ({ permission = "default", ua = "Mozilla/5.0 (Linux; Android 14)", push = true } = {}) => ({
  win: {
    ...(push ? { PushManager: function PushManager() {}, Notification: { permission } } : {}),
    matchMedia: () => ({ matches: false }),
  },
  nav: { userAgent: ua, ...(push ? { serviceWorker: {} } : {}) },
});

describe("notifications on the phone", () => {
  it("can be turned on where the browser has push", () => {
    expect(pushSupport(browser())).toBe("ready");
  });

  it("says when they are blocked", () => {
    expect(pushSupport(browser({ permission: "denied" }))).toBe("denied");
  });

  it("asks an iPhone to install the app first", () => {
    expect(pushSupport(browser({ push: false, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" })))
      .toBe("install-first");
    expect(pushSupport(browser({ push: false }))).toBe("unsupported");
  });

  it("turns the server's key into bytes", () => {
    const bytes = keyToBytes("BAEC");
    expect(Array.from(bytes)).toEqual([4, 1, 2]);
  });
});
