import { describe, expect, it } from "vitest";
import { guessColumns, missingColumns, normalize, typeOfCell, isSkippedStatus } from "../columns";
import { distinctValues, matchByName, readRows, toImportRows } from "../rows";

const NOW = new Date(2026, 11, 8, 10, 0);

describe("guessColumns", () => {
  it("finds the columns of our English export", () => {
    const header = ["Date", "Number", "Type", "Account", "Other account", "Amount", "Currency", "Category", "Description", "Project", "Status"];
    expect(guessColumns(header)).toEqual({
      date: 0, type: 2, account: 3, amount: 5, currency: 6, category: 7, description: 8, status: 10,
    });
  });
  it("finds Arabic and Swedish words, and money in/out columns", () => {
    expect(guessColumns(["التاريخ", "البيان", "وارد", "صادر"])).toEqual({ date: 0, description: 1, amountIn: 2, amountOut: 3 });
    expect(guessColumns(["Datum", "Belopp", "Text"])).toEqual({ date: 0, amount: 1, description: 2 });
  });
  it("says what is missing", () => {
    expect(missingColumns({})).toEqual(["date", "amount"]);
    expect(missingColumns({ date: 0, amountOut: 1 })).toEqual([]);
  });
});

describe("cells", () => {
  it("normalizes Arabic", () => {
    expect(normalize("الفئة")).toBe(normalize("فئه"));
    expect(normalize(" Food, Shop ")).toBe("food shop");
  });
  it("knows types and skipped statuses in all languages", () => {
    expect(typeOfCell("Income")).toBe("incomse");
    expect(typeOfCell("مصروف")).toBe("expense");
    expect(typeOfCell("Outgoing Transfer")).toBe("other");
    expect(typeOfCell("whatever")).toBeNull();
    expect(isSkippedStatus("Cancelled")).toBe(true);
    expect(isSkippedStatus("")).toBe(false);
  });
});

describe("readRows", () => {
  const table = [
    ["Date", "Type", "Account", "Amount", "Currency", "Category", "Description", "Status"],
    ["2026-12-01 10:00", "Expense", "Cash", "-12.5", "sek", "Food", "Bread", ""],
    ["2026-12-02", "Income", "Bank", "100", "", "", "Salary", ""],
    ["2026-12-02", "Outgoing Transfer", "Bank", "-50", "", "", "", ""],
    ["2026-12-03", "Expense", "Cash", "-5", "", "", "", "Cancelled"],
    ["2026-12-31", "Expense", "Cash", "-5", "", "", "", ""],
    ["bad", "Expense", "Cash", "-5", "", "", "", ""],
    ["2026-12-03", "Expense", "Cash", "", "", "", "", ""],
  ];
  const rows = readRows(table, guessColumns(table[0]), { now: NOW });

  it("reads good rows with a positive amount", () => {
    expect(rows[0]).toMatchObject({ line: 2, type: "expense", amount: 12.5, account: "Cash", currency: "SEK", category: "Food", problem: null });
    expect(rows[1]).toMatchObject({ type: "incomse", amount: 100, problem: null });
  });
  it("names the rows it can not import", () => {
    expect(rows.slice(2).map((r) => r.problem)).toEqual(["NOT_IMPORTED", "CANCELLED", "FUTURE", "DATE", "AMOUNT"]);
  });
  it("uses the sign, or money in and out, without a type column", () => {
    const signed = readRows([["d", "a"], ["2026-12-01", "-3"], ["2026-12-01", "4"]], { date: 0, amount: 1 }, { now: NOW });
    expect(signed.map((r) => [r.type, r.amount])).toEqual([["expense", 3], ["incomse", 4]]);
    const inOut = readRows([["d", "in", "out"], ["2026-12-01", "", "7"], ["2026-12-01", "9", ""]],
      { date: 0, amountIn: 1, amountOut: 2 }, { now: NOW });
    expect(inOut.map((r) => [r.type, r.amount])).toEqual([["expense", 7], ["incomse", 9]]);
  });
  it("lists names once", () => {
    expect(distinctValues(rows, "account")).toEqual(["Cash", "Bank"]);
  });
});

describe("toImportRows", () => {
  const cash = { id: "a1", name: "Cash", balances: [{ currency: "SEK" }] };
  const rows = readRows([
    ["Date", "Account", "Amount", "Currency", "Description"],
    ["2026-12-01", "cash", "-12.5", "", "Bread"],
    ["2026-12-01", "Cash", "-1", "USD", ""],
    ["2026-12-01", "Bank", "-1", "", ""],
  ], { date: 0, account: 1, amount: 2, currency: 3, description: 4 }, { now: NOW });

  it("builds the request rows and marks what the matching can not send", () => {
    const { rows: checked, send } = toImportRows(rows, {
      accountFor: (name) => matchByName([cash], name),
      categoryFor: () => "",
    });
    expect(send).toEqual([{
      type: "expense", accountId: "a1", currency: "SEK", amount: 12.5, category: null,
      description: "Bread", date: "2026-12-01T12:00:00",
    }]);
    expect(checked.map((r) => r.problem)).toEqual([null, "CURRENCY", "ACCOUNT"]);
    expect(checked[0].index).toBe(0);
  });
});
