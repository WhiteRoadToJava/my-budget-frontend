import { describe, it, expect, vi, afterEach } from "vitest";

const unsubscribePush = vi.fn();
vi.mock("../../../api/pushService", () => ({
  getPushPublicKey: vi.fn(),
  subscribePush: vi.fn(),
  unsubscribePush: (...args) => unsubscribePush(...args),
}));

import { disablePushQuietly } from "../push";

// a browser that can do push; `registration` is what getRegistration() gives
const browser = (registration) => {
  vi.stubGlobal("window", { PushManager: {}, Notification: { permission: "granted" } });
  vi.stubGlobal("navigator", {
    userAgent: "test",
    serviceWorker: {
      ready: new Promise(() => {}), // never resolves when no service worker runs
      getRegistration: async () => registration,
    },
  });
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  unsubscribePush.mockReset();
});

describe("disablePushQuietly (logout)", () => {
  it("does not wait when no service worker runs (dev server, first visit)", async () => {
    browser(undefined);
    await expect(disablePushQuietly()).resolves.toBeUndefined();
    expect(unsubscribePush).not.toHaveBeenCalled();
  });

  it("tells the server and the push service when the device was subscribed", async () => {
    const unsubscribe = vi.fn().mockResolvedValue(true);
    browser({ pushManager: { getSubscription: async () => ({ endpoint: "https://push/1", unsubscribe }) } });
    await disablePushQuietly();
    expect(unsubscribePush).toHaveBeenCalledWith("https://push/1");
    expect(unsubscribe).toHaveBeenCalled();
  });

  it("gives up after the wait when the server does not answer", async () => {
    vi.useFakeTimers();
    unsubscribePush.mockReturnValue(new Promise(() => {}));
    browser({ pushManager: { getSubscription: async () => ({ endpoint: "https://push/1", unsubscribe: vi.fn() }) } });
    const done = disablePushQuietly(3000);
    await vi.advanceTimersByTimeAsync(3000);
    await expect(done).resolves.toBeUndefined();
  });
});