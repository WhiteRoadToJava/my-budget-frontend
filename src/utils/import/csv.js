// A CSV file as rows of cells. The separator (, ; or tab) is the one the first line uses most,
// so files from Swedish Excel (;) and from "Export my data" both work.

const SEPARATORS = [",", ";", "\t"];

export const detectSeparator = (text) => {
  let firstLine = "";
  let quoted = false;
  for (const ch of text) {
    if (ch === '"') quoted = !quoted;
    if (!quoted && (ch === "\n" || ch === "\r")) break;
    if (!quoted) firstLine += ch;
  }
  let best = ",";
  let bestCount = 0;
  for (const sep of SEPARATORS) {
    const count = firstLine.split(sep).length - 1;
    if (count > bestCount) {
      best = sep;
      bestCount = count;
    }
  }
  return best;
};

export const parseCsv = (input) => {
  const text = String(input ?? "").replace(/^\uFEFF/, "");
  const separator = detectSeparator(text);
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"' && cell === "") {
      quoted = true;
    } else if (ch === separator) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  // empty lines say nothing
  return { rows: rows.filter((r) => r.some((c) => c.trim() !== "")), separator };
};

// the file's bytes as text: UTF-8, else the old Windows code page of the user's language
// (Arabic Excel saves CSV as Windows-1256, Swedish as Windows-1252)
export const decodeText = (buffer, language = "en") => {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder(language === "ar" ? "windows-1256" : "windows-1252").decode(buffer);
  }
};
