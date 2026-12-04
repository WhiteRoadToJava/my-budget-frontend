import { describe, it, expect } from "vitest";
import {
  csvCell, csvDate, csvFileName, csvFormatFor, csvNumber, transactionsCsv,
} from "../export/transactionsCsv";

const t = (key) => key.split(".").pop();
const acc = (name, currency = "USD") => ({ name, currency });

describe("csv cells", () => {
  it("quotes the separator, quotes and new lines", () => {
    expect(csvCell("plain")).toBe("plain");
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("two\nlines")).toBe('"two\nlines"');
    expect(csvCell("a;b", ";")).toBe('"a;b"');
    expect(csvCell("a;b", ",")).toBe("a;b");
  });

  it("keeps Excel from running text as a formula", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvCell("+46 70")).toBe("'+46 70");
    expect(csvCell("@sum")).toBe("'@sum");
  });

  it("writes numbers the way Excel reads them in the language", () => {
    expect(csvFormatFor("sv")).toEqual({ separator: ";", decimal: "," });
    expect(csvFormatFor("ar")).toEqual({ separator: ",", decimal: "." });
    expect(csvNumber(-12.5, ",")).toBe("-12,5");
    expect(csvNumber(1000.456, ".")).toBe("1000.46");
  });

  it("writes the date in the user's clock", () => {
    expect(csvDate(new Date(2026, 11, 4, 9, 5).toISOString())).toBe("2026-12-04 09:05");
    expect(csvDate(null)).toBe("");
    expect(csvFileName(new Date(2026, 11, 4))).toBe("mybudget-transactions-2026-12-04.csv");
  });
});

describe("transactionsCsv", () => {
  const rows = [
    { type: "expense", amount: 20, currency: "USD", createdAt: "2026-12-02T10:00:00", number: 2,
      sourceAccount: acc("Cash"), category: "1", description: "Bread, milk", projectId: "p1" },
    { type: "incomse", amount: 500, createdAt: "2026-12-01T10:00:00", number: 1,
      sourceAccount: acc("Bank", "SEK"), category: "2" },
    { type: "out-transfer", amount: 100, currency: "USD", createdAt: "2026-12-03T10:00:00", number: 3,
      sourceAccount: acc("Cash"), destinationAccount: acc("Bank"), cancelled: true },
    { type: "expense", amount: 20, currency: "USD", createdAt: "2026-12-04T10:00:00", number: 2,
      sourceAccount: acc("Cash"), reversal: true, cancelled: true },
  ];
  const csv = transactionsCsv(rows, {
    t, language: "en",
    categoryOf: (tr) => ({ 1: "Food", 2: "Salary" })[tr.category],
    projectOf: (id) => (id === "p1" ? "Shop" : undefined),
  });
  const lines = csv.replace("\uFEFF", "").trim().split("\r\n");

  it("starts with the BOM and a header, oldest row first", () => {
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(lines[0]).toBe("date,number,type,account,otherAccount,amount,currency,category,description,project,status");
    expect(lines).toHaveLength(5);
    expect(lines[1]).toBe("2026-12-01 10:00,1,incomse,Bank,,500,SEK,Salary,,,");
  });

  it("signs the amount by its effect and names category, project and status", () => {
    expect(lines[2]).toBe('2026-12-02 10:00,2,expense,Cash,,-20,USD,Food,"Bread, milk",Shop,');
    expect(lines[3]).toBe("2026-12-03 10:00,3,outTransfer,Cash,Bank,-100,USD,,,,cancelled");
    expect(lines[4]).toBe("2026-12-04 10:00,2,expense,Cash,,20,USD,,,,reversal");
  });

  it("uses ; and decimal commas in Swedish", () => {
    const sv = transactionsCsv([{ ...rows[0], amount: 12.5, description: "" }], { t, language: "sv" });
    expect(sv.trim().split("\r\n")[1]).toBe("2026-12-02 10:00;2;expense;Cash;;-12,5;USD;;;;");
  });
});