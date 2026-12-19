// Long lists in the project tabs (partners, workers, clients, stock, sale lines):
// up to SHORT_COUNT rows are shown as they are; a longer list gets a search box,
// shows its first SHORT_COUNT rows and a "show all" button.
import { normalizeText } from "../search/matchText";

export const SHORT_COUNT = 5;

export const isLong = (list = []) => list.length > SHORT_COUNT;

// every word of the query must be in the text (hamza and diacritics ignored)
export const searchList = (list = [], query = "", textOf = (x) => x?.name) => {
  const words = normalizeText(query).split(" ").filter(Boolean);
  if (words.length === 0) return list;
  return list.filter((x) => {
    const text = normalizeText(textOf(x));
    return words.every((w) => text.includes(w));
  });
};

// what to show: all matches while searching or when expanded, else the first SHORT_COUNT
export const shortList = (list = [], { query = "", expanded = false, textOf } = {}) => {
  const found = searchList(list, query, textOf);
  const searching = query.trim() !== "";
  const shown = searching || expanded || !isLong(list) ? found : found.slice(0, SHORT_COUNT);
  return { shown, found: found.length, hidden: found.length - shown.length, searching };
};
