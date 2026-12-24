import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

// the privacy policy and the account deletion page, given to Google Play
const read = (path) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

describe.each(["privacy", "delete-account"])("/%s/", (name) => {
    const html = read(`public/${name}/index.html`);

    it("is in three languages, names the developer and says how to reach us", () => {
        ["ar", "en", "sv"].forEach((lang) => expect(html).toContain(`<section id="${lang}" lang="${lang}"`));
        expect(html).toContain("WhiteRoadToJava");
        expect(html).toContain("mailto:mybudget.app6@gmail.com");
    });

    it("does not lead to the price: the Android app opens it", () => {
        expect(html).not.toMatch(/<a [^>]*href="(\/|\/help\/|\/en\/|\/sv\/|https:\/\/mybudget\.win\/)"/);
    });

    it("is in the sitemap, and the service worker does not answer it with the app", () => {
        expect(read("public/sitemap.xml")).toContain(`<loc>https://mybudget.win/${name}/</loc>`);
        expect(read("vite.config.js")).toContain(`/^\\/${name}\\//`);
    });
});