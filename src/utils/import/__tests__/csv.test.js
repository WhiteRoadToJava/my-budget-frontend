import { describe, expect, it } from "vitest";
import { decodeText, detectSeparator, parseCsv } from "../csv";

describe("parseCsv", () => {
  it("reads our own export (BOM, CRLF, quotes)", () => {
    const text = '﻿Date,Amount,Description\r\n2026-12-04 15:27,-12.5,"Food, shop"\r\n2026-12-05,100,"say ""hi"""\r\n';
    const { rows, separator } = parseCsv(text);
    expect(separator).toBe(",");
    expect(rows).toEqual([
      ["Date", "Amount", "Description"],
      ["2026-12-04 15:27", "-12.5", "Food, shop"],
      ["2026-12-05", "100", 'say "hi"'],
    ]);
  });
  it("finds ; and tab, and keeps new lines inside quotes", () => {
    expect(detectSeparator("Datum;Belopp;Text\n1;2;3")).toBe(";");
    expect(detectSeparator("a\tb\tc")).toBe("\t");
    expect(parseCsv('a;b\n1;"x\ny"\n\n').rows).toEqual([["a", "b"], ["1", "x\ny"]]);
  });
});

describe("decodeText", () => {
  it("reads UTF-8, and old Arabic and Swedish Excel files", () => {
    expect(decodeText(new TextEncoder().encode("مصروف;Kaffe"))).toBe("مصروف;Kaffe");
    expect(decodeText(new Uint8Array([0xe3, 0xd5, 0xd1, 0xe6, 0xdd]), "ar")).toBe("مصروف");
    expect(decodeText(new Uint8Array([0x6b, 0xf6, 0x70]), "sv")).toBe("köp");
  });
});
