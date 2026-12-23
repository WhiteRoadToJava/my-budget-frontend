// One name once in a project's partners, clients, items or workers.
// "Ali", " ali " and "أحمد" / "احمد" count as the same name; the server compares the same way (NameRules).
import { normalizeText } from "../search/matchText";

export const nameKey = (name) => normalizeText(name);

// does another row have the same name as the row at index? (an empty name is checked elsewhere)
export const sameNameAs = (rows = [], index, nameOf = (r) => r?.name) => {
  const key = nameKey(nameOf(rows[index]));
  return key !== "" && rows.some((r, i) => i !== index && nameKey(nameOf(r)) === key);
};

// the first name that repeats an earlier one, trimmed, or null
export const repeatedName = (rows = [], nameOf = (r) => r?.name) => {
  const seen = new Set();
  for (const r of rows) {
    const key = nameKey(nameOf(r));
    if (key === "") continue;
    if (seen.has(key)) return String(nameOf(r)).trim();
    seen.add(key);
  }
  return null;
};

// the server's answer when two rows have the same name: 400 { code: "DUPLICATE_NAME", name }
export const duplicateFromServer = (err) =>
  err?.response?.status === 400 && err.response.data?.code === "DUPLICATE_NAME" ? err.response.data.name ?? "" : null;
