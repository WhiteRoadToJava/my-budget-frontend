import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

// The landing page in three languages: public/landing.html is served on "/" (see the Dockerfile),
// public/sv/index.html on /sv/ and public/en/index.html on /en/. Google must be able to read them.
const read = (file) => readFileSync(new URL(`../../../public/${file}`, import.meta.url), "utf8");
const PAGES = [
  ["ar", "landing.html", "https://mybudget.win/"],
  ["sv", "sv/index.html", "https://mybudget.win/sv/"],
  ["en", "en/index.html", "https://mybudget.win/en/"],
];
const sitemap = read("sitemap.xml");

describe.each(PAGES)("landing page (%s)", (lang, file, url) => {
  const html = read(file);

  it("has its language, title, description and one address", () => {
    expect(html).toContain(`<html lang="${lang}"`);
    expect(html).toMatch(/<title>[^<]+<\/title>/);
    expect(html).toContain('<meta name="description"');
    expect(html).toContain(`<link rel="canonical" href="${url}" />`);
    expect(sitemap).toContain(`<loc>${url}</loc>`);
  });

  it("points to the same page in the other languages", () => {
    PAGES.forEach(([other, , otherUrl]) =>
      expect(html).toContain(`<link rel="alternate" hreflang="${other}" href="${otherUrl}" />`));
    expect(html).toContain('hreflang="x-default" href="https://mybudget.win/"');
  });

  it("its structured data is valid JSON with the price and the questions", () => {
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map((m) => JSON.parse(m[1]));
    const app = blocks.find((b) => b["@type"] === "SoftwareApplication");
    const faq = blocks.find((b) => b["@type"] === "FAQPage");
    expect(app.offers.map((o) => o.price)).toEqual(["3", "30"]);
    const shown = [...html.matchAll(/<summary>([^<]+)<\/summary>/g)].map((m) => m[1]);
    expect(faq.mainEntity.map((q) => q.name)).toEqual(shown);
  });
});
