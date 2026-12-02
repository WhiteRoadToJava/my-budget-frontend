import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";

// the public guide (public/help/<topic>/index.html): every page has its own address and is in the sitemap
const helpDir = new URL("../../../public/help/", import.meta.url);
const sitemap = readFileSync(new URL("../../../public/sitemap.xml", import.meta.url), "utf8");
const topics = readdirSync(helpDir).filter((name) => statSync(new URL(name, helpDir)).isDirectory());
const pages = [["/help/", "index.html"], ...topics.map((t) => [`/help/${t}/`, `${t}/index.html`])];

describe("guide pages", () => {
  it.each(pages)("%s has a title, a description, its canonical address and is in the sitemap", (path, file) => {
    const html = readFileSync(new URL(file, helpDir), "utf8");
    expect(html).toMatch(/<title>[^<]+<\/title>/);
    expect(html).toContain('<meta name="description"');
    expect(html).toContain(`<link rel="canonical" href="https://mybudget.win${path}" />`);
    expect(sitemap).toContain(`<loc>https://mybudget.win${path}</loc>`);
    const crumbs = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(JSON.parse(crumbs[1])["@type"]).toBe("BreadcrumbList");
  });

  it("the front page links to every topic", () => {
    const index = readFileSync(new URL("index.html", helpDir), "utf8");
    topics.forEach((t) => expect(index).toContain(`href="/help/${t}/"`));
  });
});