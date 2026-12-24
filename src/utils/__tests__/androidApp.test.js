import { describe, it, expect } from "vitest";
import { ANDROID_PACKAGE, detectAndroidApp, openedByAndroidApp } from "../pwa/androidApp";

const page = ({ referrer = "", search = "", saved = {} } = {}) => ({
  document: { referrer },
  location: { search },
  sessionStorage: {
    getItem: (key) => saved[key] ?? null,
    setItem: (key, value) => { saved[key] = value; },
  },
});

describe("the Android app from Google Play", () => {
  it("is known by its package or its start address", () => {
    expect(openedByAndroidApp({ referrer: `android-app://${ANDROID_PACKAGE}/` })).toBe(true);
    expect(openedByAndroidApp({ search: "?source=android" })).toBe(true);
  });

  it("is not the site, nor a link opened from another Android app", () => {
    expect(openedByAndroidApp()).toBe(false);
    expect(openedByAndroidApp({ referrer: "android-app://com.whatsapp/" })).toBe(false);
    expect(openedByAndroidApp({ referrer: `android-app://${ANDROID_PACKAGE}.other/` })).toBe(false);
    expect(openedByAndroidApp({ referrer: "https://mybudget.win/" })).toBe(false);
  });

  it("stays known after a page load without the referrer, as after signing out", () => {
    const saved = {};
    expect(detectAndroidApp(page({ search: "?source=android", saved }))).toBe(true);
    expect(detectAndroidApp(page({ saved }))).toBe(true);
    expect(detectAndroidApp(page())).toBe(false);
  });

  it("works when the storage is blocked", () => {
    const blocked = { ...page({ search: "?source=android" }), sessionStorage: undefined };
    expect(detectAndroidApp(blocked)).toBe(true);
  });
});