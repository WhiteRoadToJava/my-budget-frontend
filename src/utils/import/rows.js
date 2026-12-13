// From the file's table to the rows the server gets, with what is wrong with each one.
import { isSkippedStatus, normalize, typeOfCell } from "./columns";
import { cellText, isFutureDay, localDateTime, parseAmount, parseDate } from "./values";
import { firstCurrency, hasCurrency } from "../accounts/pockets";

export const MAX_ROWS = 1000;

const cell = (row, index) => (index === undefined ? undefined : row[index]);

// table: [header, ...rows]; mapping: { field: column }; decimal: the file's decimal sign.
// Each row: { line, type, amount, date, account, currency, category, description, problem }.
// problem: null (can be imported), "NOT_IMPORTED" (transfer, debt, fee), "CANCELLED",
// "DATE", "FUTURE", "AMOUNT" or "TYPE"
export const readRows = (table, mapping, { decimal = ".", now = new Date() } = {}) =>
  table.slice(1).map((row, i) => {
    const line = i + 2;
    const text = (field) => cellText(cell(row, mapping[field]));
    const base = {
      line,
      account: text("account"),
      currency: text("currency").toUpperCase(),
      category: text("category"),
      description: text("description"),
      type: null,
      amount: null,
      date: null,
      problem: null,
    };

    let amount;
    if (mapping.amount !== undefined) {
      amount = parseAmount(cell(row, mapping.amount), decimal);
    } else {
      const moneyIn = parseAmount(cell(row, mapping.amountIn), decimal);
      const moneyOut = parseAmount(cell(row, mapping.amountOut), decimal);
      amount = moneyIn === null && moneyOut === null ? null : Math.abs(moneyIn ?? 0) - Math.abs(moneyOut ?? 0);
    }

    const typeText = text("type");
    let type = typeText ? typeOfCell(typeText) : null;
    if (type === "other") return { ...base, problem: "NOT_IMPORTED" };
    if (isSkippedStatus(text("status"))) return { ...base, problem: "CANCELLED" };
    if (typeText && type === null) return { ...base, problem: "TYPE" };

    const date = parseDate(cell(row, mapping.date));
    if (!date) return { ...base, problem: "DATE" };
    if (isFutureDay(date, now)) return { ...base, date, problem: "FUTURE" };
    if (amount === null || !Number.isFinite(amount) || Math.abs(amount) < 0.005) {
      return { ...base, date, problem: "AMOUNT" };
    }
    // without a type column the sign says it: money out is negative
    if (!type) type = amount < 0 ? "expense" : "incomse";
    return { ...base, date, type, amount: Math.round(Math.abs(amount) * 100) / 100 };
  });

// the different names in a column, so each can be matched once: ["Cash", "Bank"]
export const distinctValues = (rows, field) =>
  [...new Set(rows.filter((r) => r.problem === null).map((r) => r[field]))];

// the account with that name (case, marks and spaces ignored), or undefined
export const matchByName = (items, name, labelOf = (item) => item.name) => {
  const wanted = normalize(name);
  if (!wanted) return undefined;
  return items.find((item) => normalize(labelOf(item)) === wanted);
};

// the rows to send, and the ones that can not be sent because of the matching:
// accountFor(name) -> account or undefined; categoryFor(type, name) -> category key or "".
// A row's currency must be one of its account's; none in the file = the account's first.
export const toImportRows = (rows, { accountFor, categoryFor }) => {
  const send = [];
  const checked = rows.map((row) => {
    if (row.problem) return row;
    const account = accountFor(row.account);
    if (!account) return { ...row, problem: "ACCOUNT" };
    const currency = row.currency || firstCurrency(account);
    if (!hasCurrency(account, currency)) return { ...row, problem: "CURRENCY" };
    const request = {
      type: row.type,
      accountId: account.id,
      currency,
      amount: row.amount,
      category: categoryFor(row.type, row.category) || null,
      description: row.description || null,
      date: localDateTime(row.date),
    };
    send.push(request);
    return { ...row, accountName: account.name, currency, request, index: send.length - 1 };
  });
  return { rows: checked, send };
};
