import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { GUIDE_SECTIONS, normalize, searchGuide, sectionForPath, sectionFromHash, sectionText } from "../guide/guide";

const read = (lang) =>
  JSON.parse(readFileSync(new URL(`../../locales/${lang}/translation.json`, import.meta.url), "utf8"));
const languages = { ar: read("ar"), en: read("en"), sv: read("sv") };

// a small i18n.t over one translation file: dotted keys, returnObjects and defaultValue
const tFor = (data) => (key, options = {}) => {
  const value = key.split(".").reduce((o, k) => (o == null ? undefined : o[k]), data);
  if (value === undefined) return options.defaultValue ?? key;
  if (typeof value === "object" && !options.returnObjects) return key;
  return value;
};

describe("guide texts", () => {
  it.each(Object.keys(languages))("every section is written in %s", (lang) => {
    const guide = languages[lang].guide;
    for (const key of ["title", "hint", "search", "noMatch", "openPage", "readMore", "notFoundTitle", "askUs"]) {
      expect(guide[key], key).toBeTruthy();
    }
    expect(languages[lang].menu.guide).toBeTruthy();
    for (const { id } of GUIDE_SECTIONS) {
      const s = guide.sections[id];
      expect(s?.title, id).toBeTruthy();
      expect(s.intro, id).toBeTruthy();
      expect(Array.isArray(s.steps) && s.steps.length > 0, id).toBe(true);
    }
  });

  it("the languages have the same sections and the same number of steps", () => {
    const shape = (lang) =>
      Object.fromEntries(Object.entries(languages[lang].guide.sections).map(([id, s]) => [id, s.steps.length]));
    expect(shape("en")).toEqual(shape("ar"));
    expect(shape("sv")).toEqual(shape("ar"));
  });

  it("the longer pages it links to exist", () => {
    GUIDE_SECTIONS.filter((s) => s.help).forEach(({ help }) => {
      expect(existsSync(new URL(`../../../public${help}index.html`, import.meta.url)), help).toBe(true);
    });
  });
});

describe("normalize", () => {
  it("makes Arabic spellings meet", () => {
    expect(normalize("إلغاء")).toBe(normalize("الغاء"));
    expect(normalize("مُعامَلة")).toBe("معامله");
    expect(normalize("  Transfer  Fee ")).toBe("transfer fee");
    expect(normalize(null)).toBe("");
  });
});

describe("searchGuide", () => {
  const ar = tFor(languages.ar);
  const en = tFor(languages.en);

  it("gives every section for an empty search", () => {
    expect(searchGuide("", ar)).toHaveLength(GUIDE_SECTIONS.length);
    expect(searchGuide("   ", ar)).toHaveLength(GUIDE_SECTIONS.length);
  });

  it("finds sections by any of their words, whatever the spelling", () => {
    expect(searchGuide("الغاء", ar).map((s) => s.id)).toContain("cancel");
    expect(searchGuide("دين", ar).map((s) => s.id)).toContain("debts");
    expect(searchGuide("EXCHANGE rate", en).map((s) => s.id)).toContain("exchangeRates");
  });

  it("needs every word", () => {
    expect(searchGuide("debt zzzz", en)).toHaveLength(0);
  });

  it("reads the steps and the tip", () => {
    expect(sectionText("transfers", en)).toContain(languages.en.guide.sections.transfers.tip);
    expect(searchGuide("calendar", en).map((s) => s.id)).toContain("transactions");
  });
});

describe("sectionFromHash", () => {
  it("knows the sections only", () => {
    expect(sectionFromHash("#debts")).toBe("debts");
    expect(sectionFromHash("debts")).toBe("debts");
    expect(sectionFromHash("#nothing")).toBeNull();
    expect(sectionFromHash("")).toBeNull();
    expect(sectionFromHash(undefined)).toBeNull();
  });
});

describe("sectionForPath", () => {
  it("knows the section of each app page", () => {
    expect(sectionForPath("/user")).toBe("start");
    expect(sectionForPath("/user/")).toBe("start");
    expect(sectionForPath("/user/accounts")).toBe("accounts");
    expect(sectionForPath("/user/accounts/abc123")).toBe("accounts");
    expect(sectionForPath("/user/accounts/search")).toBe("reports");
    expect(sectionForPath("/user/calendar")).toBe("transactions");
    expect(sectionForPath("/user/debts/d1")).toBe("debts");
    expect(sectionForPath("/user/projects/partners")).toBe("projects");
    expect(sectionForPath("/user/subscription")).toBe("settings");
    expect(sectionForPath("/user/import")).toBe("import");
  });

  it("has none for the guide, support or unknown pages", () => {
    expect(sectionForPath("/user/guide")).toBeNull();
    expect(sectionForPath("/user/support")).toBeNull();
    expect(sectionForPath("/user/accountsX")).toBeNull();
    expect(sectionForPath("")).toBeNull();
    expect(sectionForPath(undefined)).toBeNull();
  });

  it("points only at sections that exist", () => {
    const ids = GUIDE_SECTIONS.map((s) => s.id);
    for (const path of ["/user", "/user/accounts", "/user/accounts/search", "/user/transactions", "/user/debts",
      "/user/schedule", "/user/projects", "/user/categories", "/user/exchange-rates", "/user/notifications",
      "/user/settings", "/user/import"]) {
      expect(ids).toContain(sectionForPath(path));
    }
  });
});
