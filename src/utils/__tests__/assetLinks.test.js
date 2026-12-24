import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { ANDROID_PACKAGE } from "../pwa/androidApp";

// Android reads this file to trust the app from Google Play: without it the browser bar shows
const links = JSON.parse(readFileSync(new URL("../../../public/.well-known/assetlinks.json", import.meta.url), "utf8"));

describe("assetlinks.json", () => {
  it("names our Android app, with whole SHA-256 fingerprints", () => {
    const [{ relation, target }] = links;
    expect(relation).toContain("delegate_permission/common.handle_all_urls");
    expect(target.package_name).toBe(ANDROID_PACKAGE);
    expect(target.sha256_cert_fingerprints.length).toBeGreaterThan(0);
    target.sha256_cert_fingerprints.forEach((f) => expect(f).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/));
  });
});