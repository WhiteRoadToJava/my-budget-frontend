// Reading the cells of an imported file: amounts and dates written in many ways.

// Arabic-Indic and Persian digits, and the Arabic decimal and thousands signs, as plain ones
export const plainDigits = (text) =>
  String(text)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, ".")
    .replace(/٬/g, ",");

// "1 234,56" "1,234.56" "1.234,56" "12,5" "-12" "(12)" "12-" "'-12" "12 kr" "SEK 12,50"
// decimal: the decimal sign the file probably uses ("," when it is split by ";"), for "1,234"
export const parseAmount = (value, decimal = ".") => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (value === null || value === undefined) return null;
  let text = plainDigits(value).trim().replace(/^'/, "").replace(/[−–—]/g, "-");
  if (!text) return null;
  let negative = /^\(.*\)$/.test(text);
  text = text.replace(/[^\d.,-]/g, "");
  if (/^-|-$/.test(text)) negative = true;
  text = text.replace(/-/g, "");
  if (!/\d/.test(text)) return null;

  const lastComma = text.lastIndexOf(",");
  const lastDot = text.lastIndexOf(".");
  let decimalSign = null;
  if (lastComma >= 0 && lastDot >= 0) {
    decimalSign = lastComma > lastDot ? "," : ".";
  } else if (lastComma >= 0 || lastDot >= 0) {
    const sign = lastComma >= 0 ? "," : ".";
    const count = text.split(sign).length - 1;
    const after = text.length - text.lastIndexOf(sign) - 1;
    // "1.234.567" is thousands; "1,234" is thousands unless the file writes decimals with ","
    if (count === 1 && (sign === decimal || after !== 3)) decimalSign = sign;
  }
  const thousands = decimalSign === "," ? "." : ",";
  let clean = text.split(thousands).join("");
  if (decimalSign === null) clean = clean.replace(/[.,]/g, "");
  else clean = clean.replace(decimalSign, ".");
  const n = Number(clean);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
};

const EXCEL_EPOCH = Date.UTC(1899, 11, 30);

const validDate = (y, m, d, h = 12, min = 0, s = 0) => {
  if (m < 1 || m > 12 || d < 1 || d > 31 || h > 23 || min > 59 || s > 59) return null;
  const date = new Date(y, m - 1, d, h, min, s);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
};

// a Date in the user's clock, or null. Day first (31/12/2026), or year first (2026-12-31);
// a date without a time gets 12:00, so it stays on its day in every time zone
export const parseDate = (value) => {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    // Excel dates come as midnight UTC of that day
    return validDate(value.getUTCFullYear(), value.getUTCMonth() + 1, value.getUTCDate(),
      value.getUTCHours() || 12, value.getUTCMinutes(), value.getUTCSeconds());
  }
  if (typeof value === "number") {
    if (value < 20000 || value > 80000) return null; // an Excel day number (1954..2119)
    return parseDate(new Date(EXCEL_EPOCH + Math.round(value * 86400000)));
  }
  if (value === null || value === undefined) return null;
  const text = plainDigits(value).trim();
  const time = "(?:[ T,]+(\\d{1,2}):(\\d{2})(?::(\\d{2}))?)?";
  const iso = text.match(new RegExp(`^(\\d{4})[-/.](\\d{1,2})[-/.](\\d{1,2})${time}`));
  if (iso) {
    const [, y, m, d, h, min, s] = iso;
    return validDate(+y, +m, +d, h === undefined ? 12 : +h, +(min ?? 0), +(s ?? 0));
  }
  const dmy = text.match(new RegExp(`^(\\d{1,2})[-/.](\\d{1,2})[-/.](\\d{4}|\\d{2})(?!\\d)${time}`));
  if (dmy) {
    const [, d, m, yy, h, min, s] = dmy;
    const y = yy.length === 2 ? 2000 + Number(yy) : Number(yy);
    return validDate(y, +m, +d, h === undefined ? 12 : +h, +(min ?? 0), +(s ?? 0));
  }
  return null;
};

const two = (n) => String(n).padStart(2, "0");

// what the server reads: "2026-12-04T15:27:00" in the user's clock
export const localDateTime = (date) =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`;

export const isFutureDay = (date, now = new Date()) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()) >
  new Date(now.getFullYear(), now.getMonth(), now.getDate());

// a cell as text: numbers as they are, dates as yyyy-mm-dd, nothing as ""
export const cellText = (value) => {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  return String(value).trim();
};
