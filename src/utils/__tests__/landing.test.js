import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

// public/landing.html is served on "/" (see the Dockerfile): it must stay readable for Google
const html = readFileSync(new URL("../../../public/landing.html", import.meta.url), "utf8");

describe("landing page", () => {
  it("has its title, description and one address", () => {
    expect(html).toMatch(/<title>[^<]+<\/title>/);
    expect(html).toContain('<meta name="description"');
    expect(html).toContain('<link rel="canonical" href="https://mybudget.win/" />');
  });

  it("its structured data is valid JSON with the price and the questions", () => {
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map((m) => JSON.parse(m[1]));
    const app = blocks.find((b) => b["@type"] === "SoftwareApplication");
    const faq = blocks.find((b) => b["@type"] === "FAQPage");
    expect(app.offers.map((o) => o.price)).toEqual(["3", "30"]);
    expect(faq.mainEntity.length).toBeGreaterThan(3);
  });

  it("every question in the page is also in the structured data", () => {
    const shown = [...html.matchAll(/<summary>([^<]+)<\/summary>/g)].map((m) => m[1]);
    const faq = [...html.matchAll(/"name": "([^"]+؟)"/g)].map((m) => m[1]);
    expect(shown).toEqual(faq);
  });
});