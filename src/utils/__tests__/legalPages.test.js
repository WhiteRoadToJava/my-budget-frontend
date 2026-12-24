import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

// the privacy policy and the account deletion page, given to Google Play
const read = (path) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

it("the sitemap is one list: every address is inside <urlset>", () => {
  const sitemap = read("public/sitemap.xml");
  const list = sitemap.slice(sitemap.indexOf("<urlset"), sitemap.indexOf("</urlset>"));
  expect(list.match(/<loc>/g)).toHaveLength(sitemap.match(/<loc>/g).length);
});

it("every landing page links to the privacy policy and knows a signed-in user", () => {
  ["public/landing.html", "public/en/index.html", "public/sv/index.html"].forEach((page) => {
    expect(read(page)).toContain('href="/privacy/');
    expect(read(page)).toContain('localStorage.getItem("authUser")');
  });
});

// the Android app shows the guide: Google allows no other way of paying there
it("the guide does not send anyone to WhatsApp to renew", () => {
  ["ar", "en", "sv"].forEach((lang) => {
    const { steps } = JSON.parse(read(`src/locales/${lang}/translation.json`)).guide.sections.settings;
    expect(steps.join(" ")).not.toMatch(/whatsapp|واتساب/i);
  });
});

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