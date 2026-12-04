// "Export my data": all the user's transactions as a CSV file that Excel opens correctly.
// Pure functions; the settings page gives the texts (t) and the names (categoryOf, projectOf).
import { isReversal, otherAccountName, signedAmount } from "../transactions/transactionList";
import { transactionCurrency } from "../accounts/pockets";
import { typeLabelKey } from "../transactionTypes";

// Swedish Excel splits columns on ";" and writes 12,50; the others use "," and 12.50
export const csvFormatFor = (language) =>
  language === "sv" ? { separator: ";", decimal: "," } : { separator: ",", decimal: "." };

// Text that Excel would run as a formula (=, +, -, @ at the start) gets a ' in front.
// Quotes are doubled, and the cell is quoted when it holds the separator, a quote or a new line.
export const csvCell = (value, separator = ",") => {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (text.includes(separator) || /["\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
};

// a number as Excel reads it in that language (no thousands separator)
export const csvNumber = (value, decimal) => {
  const n = Math.round(Number(value) * 100) / 100;
  if (!Number.isFinite(n)) return "";
  const text = String(n);
  return decimal === "," ? text.replace(".", ",") : text;
};

// "2026-12-04 15:27" in the user's clock (empty for a missing or broken date)
export const csvDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const two = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
};

// oldest first, the order of a bookkeeping file
export const byDate = (a, b) =>
  (new Date(a.createdAt).getTime() || 0) - (new Date(b.createdAt).getTime() || 0) ||
  (Number(a.number) || 0) - (Number(b.number) || 0);

export const transactionsCsv = (transactions = [], { t, language, categoryOf = () => "", projectOf = () => "" }) => {
  const { separator, decimal } = csvFormatFor(language);
  const header = [
    t("settings.data.columns.date"),
    t("settings.data.columns.number"),
    t("settings.data.columns.type"),
    t("settings.data.columns.account"),
    t("settings.data.columns.otherAccount"),
    t("settings.data.columns.amount"),
    t("settings.data.columns.currency"),
    t("settings.data.columns.category"),
    t("settings.data.columns.description"),
    t("settings.data.columns.project"),
    t("settings.data.columns.status"),
  ];
  const rows = [...transactions].sort(byDate).map((tr) => {
    const typeKey = typeLabelKey(tr.type);
    const status = isReversal(tr)
      ? t("settings.data.reversal")
      : tr.cancelled ? t("settings.data.cancelled") : "";
    return [
      csvDate(tr.createdAt),
      tr.number ?? "",
      typeKey ? t(typeKey) : tr.type,
      tr.sourceAccount?.name ?? "",
      otherAccountName(tr) ?? "",
      // the amount's effect on the account: money out is negative
      { number: csvNumber(signedAmount(tr), decimal) },
      transactionCurrency(tr),
      categoryOf(tr) ?? "",
      tr.description ?? "",
      tr.projectId ? projectOf(tr.projectId) ?? "" : "",
      status,
    ];
  });
  const line = (cells) =>
    cells.map((c) => (c && typeof c === "object" ? c.number : csvCell(c, separator))).join(separator);
  // the BOM tells Excel the file is UTF-8, so Arabic and å ä ö show correctly
  return "\uFEFF" + [header, ...rows].map(line).join("\r\n") + "\r\n";
};

// mybudget-transactions-2026-12-04.csv
export const csvFileName = (now = new Date()) => `mybudget-transactions-${csvDate(now).slice(0, 10)}.csv`;