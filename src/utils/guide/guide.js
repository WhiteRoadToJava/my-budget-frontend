// The in-app guide ("How it works"): one section per part of the app.
// The texts are in the translations under guide.sections.<id> (title, intro, steps[], tip?).
// link: the page the section is about; help: the longer public page (public/help, Arabic);
// install: the section shows the "Download the app" box (it has no page of its own).
export const GUIDE_SECTIONS = [
  { id: "start", link: "/user/accounts" },
  { id: "accounts", link: "/user/accounts" },
  { id: "transactions", link: "/user/transactions" },
  { id: "transfers", link: "/user/transactions", help: "/help/multi-currency/" },
  { id: "cancel", link: "/user/transactions" },
  { id: "categories", link: "/user/categories" },
  { id: "debts", link: "/user/debts", help: "/help/client-debts/" },
  { id: "schedules", link: "/user/schedule" },
  { id: "reports", link: "/user/accounts/search", help: "/help/pdf-statements/" },
  { id: "exchangeRates", link: "/user/exchange-rates", help: "/help/multi-currency/" },
  { id: "projects", link: "/user/projects", help: "/help/project-profit-partners/" },
  { id: "offline", install: true },
  { id: "notifications", link: "/user/notifications" },
  { id: "settings", link: "/user/settings" },
  { id: "import", link: "/user/import" },
];

export const sectionIds = () => GUIDE_SECTIONS.map((s) => s.id);

// For searching: lower case, no Arabic diacritics or tatweel, one form of alef, ya and ta marbuta,
// so "إلغاء" finds "الغاء" and "مُعاملة" finds "معاملة".
export const normalize = (text) =>
  String(text ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .trim();

// the section's words, from the translations (t: i18n.t)
export const sectionText = (id, t) => {
  const steps = t(`guide.sections.${id}.steps`, { returnObjects: true });
  const tip = t(`guide.sections.${id}.tip`, { defaultValue: "" });
  return [
    t(`guide.sections.${id}.title`),
    t(`guide.sections.${id}.intro`),
    ...(Array.isArray(steps) ? steps : []),
    tip,
  ].join(" ");
};

// the sections whose words hold every word of the query; all of them for an empty query
export const searchGuide = (query, t, sections = GUIDE_SECTIONS) => {
  const words = normalize(query).split(" ").filter(Boolean);
  if (words.length === 0) return sections;
  return sections.filter((section) => {
    const text = normalize(sectionText(section.id, t));
    return words.every((w) => text.includes(w));
  });
};

// "#debts" -> "debts" when it is a section, otherwise null
export const sectionFromHash = (hash) => {
  const id = decodeURIComponent(String(hash ?? "").replace(/^#/, ""));
  return GUIDE_SECTIONS.some((s) => s.id === id) ? id : null;
};

// The guide section for an app page (the "?" in the top bar), or null where there is none.
// Longer paths first: "/user/accounts/search" is the reports page, not an account.
const PAGE_SECTIONS = [
  ["/user/accounts/search", "reports"],
  ["/user/accounts", "accounts"],
  ["/user/transactions", "transactions"],
  ["/user/calendar", "transactions"],
  ["/user/debts", "debts"],
  ["/user/schedule", "schedules"],
  ["/user/projects", "projects"],
  ["/user/categories", "categories"],
  ["/user/exchange-rates", "exchangeRates"],
  ["/user/notifications", "notifications"],
  ["/user/settings", "settings"],
  ["/user/subscription", "settings"],
  ["/user/import", "import"],
];

export const sectionForPath = (pathname) => {
  const path = String(pathname ?? "").replace(/\/+$/, "") || "/";
  if (path === "/user") return "start";
  const match = PAGE_SECTIONS.find(([prefix]) => path === prefix || path.startsWith(prefix + "/"));
  return match ? match[1] : null;
};
