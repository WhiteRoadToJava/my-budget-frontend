// Which column of the file holds what. Our own export's headers (in the three languages)
// and common words are found by themselves; the user can change every choice.
import en from "../../locales/en/translation.json";
import ar from "../../locales/ar/translation.json";
import sv from "../../locales/sv/translation.json";

export const FIELDS = ["date", "type", "account", "amount", "amountIn", "amountOut", "currency", "category", "description", "status"];

// lower case, no Arabic marks, one form of alef/ta marbuta/ya, no "ال" in front
export const normalize = (text) =>
  String(text ?? "")
    .toLowerCase()
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/^ال(?=\p{L}{2,})/u, "");

const LOCALES = [en, ar, sv];
const exportLabel = (column) => LOCALES.map((l) => l.settings?.data?.columns?.[column]).filter(Boolean);

const WORDS = {
  date: [...exportLabel("date"), "date", "day", "datum", "dag", "تاريخ", "يوم"],
  type: [...exportLabel("type"), "type", "kind", "typ", "نوع"],
  account: [...exportLabel("account"), "account", "konto", "حساب", "صندوق"],
  amount: [...exportLabel("amount"), "amount", "sum", "value", "belopp", "summa", "مبلغ", "قيمه"],
  amountIn: ["income", "in", "credit", "deposit", "inkomst", "insattning", "insättning", "دخل", "وارد", "دائن", "ايراد", "مقبوضات"],
  amountOut: ["expense", "out", "debit", "withdrawal", "utgift", "uttag", "مصروف", "صادر", "مدين", "مدفوعات"],
  currency: [...exportLabel("currency"), "currency", "valuta", "عمله"],
  category: [...exportLabel("category"), "category", "kategori", "فئه", "تصنيف", "بند"],
  description: [...exportLabel("description"), "description", "note", "notes", "text", "details", "memo", "beskrivning", "anteckning", "وصف", "بيان", "ملاحظات", "تفاصيل", "شرح"],
  status: [...exportLabel("status"), "status", "حاله"],
};
const NORMALIZED = Object.fromEntries(
  Object.entries(WORDS).map(([field, words]) => [field, new Set(words.map(normalize))]),
);

// { date: 0, amount: 5, ... }: each column used once, a field left out when no header fits
export const guessColumns = (header = []) => {
  const used = new Set();
  const mapping = {};
  for (const field of FIELDS) {
    const index = header.findIndex((h, i) => !used.has(i) && NORMALIZED[field].has(normalize(h)));
    if (index >= 0) {
      mapping[field] = index;
      used.add(index);
    }
  }
  // one amount column wins over in/out columns that happen to match too
  if (mapping.amount !== undefined) {
    delete mapping.amountIn;
    delete mapping.amountOut;
  }
  return mapping;
};

// enough to read a row: a date and an amount (one column, or money in and out)
export const missingColumns = (mapping) => {
  const missing = [];
  if (mapping.date === undefined) missing.push("date");
  if (mapping.amount === undefined && mapping.amountIn === undefined && mapping.amountOut === undefined) {
    missing.push("amount");
  }
  return missing;
};

// the type written in a cell: "incomse", "expense", "other" (transfers, debts, fees) or null (unknown)
const TYPE_KEYS = {
  incomse: ["incomse"],
  expense: ["expense"],
  other: ["inTransfer", "outTransfer", "debtIn", "debtOut", "transferFeeIn", "transferFeeOut"],
};
const TYPE_WORDS = Object.fromEntries(Object.entries(TYPE_KEYS).map(([type, keys]) => [type, new Set([
  ...keys.flatMap((k) => LOCALES.map((l) => l.transactionDetails?.[k])).filter(Boolean),
  ...(type === "incomse" ? ["income", "in", "inkomst", "intakt", "intäkt", "دخل", "ايراد", "وارد"] : []),
  ...(type === "expense" ? ["expense", "out", "utgift", "kostnad", "مصروف", "مصاريف", "صادر"] : []),
  ...(type === "other" ? ["transfer", "overforing", "överföring", "تحويل", "دين"] : []),
].map(normalize))]));

export const typeOfCell = (text) => {
  const value = normalize(text);
  if (!value) return null;
  return Object.keys(TYPE_WORDS).find((type) => TYPE_WORDS[type].has(value)) ?? null;
};

// a row our export marked cancelled or as the reversal line of a cancellation
const SKIP_STATUS = new Set(["cancelled", "reversal"]
  .flatMap((k) => LOCALES.map((l) => l.settings?.data?.[k])).filter(Boolean).map(normalize));

export const isSkippedStatus = (text) => SKIP_STATUS.has(normalize(text));
