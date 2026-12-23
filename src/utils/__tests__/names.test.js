import { describe, expect, it } from "vitest";
import { duplicateFromServer, repeatedName, sameNameAs } from "../lists/names";

const rows = [{ name: "Ali Hassan" }, { name: "أحمد" }, { name: "Omar" }];

describe("one name once", () => {
  it("finds another row with the same name, ignoring case, spaces and hamza", () => {
    expect(sameNameAs([...rows, { name: "  ali   hassan " }], 3)).toBe(true);
    expect(sameNameAs([...rows, { name: "احمد" }], 3)).toBe(true);
    expect(sameNameAs([...rows, { name: "Sami" }], 3)).toBe(false);
    expect(sameNameAs(rows, 0)).toBe(false);
  });

  it("does not compare empty names", () => {
    expect(sameNameAs([{ name: "" }, { name: " " }], 1)).toBe(false);
  });

  it("names the first repeated name of a list", () => {
    expect(repeatedName([...rows, { name: "OMAR " }])).toBe("OMAR");
    expect(repeatedName(rows)).toBe(null);
  });

  it("reads the server's answer", () => {
    expect(duplicateFromServer({ response: { status: 400, data: { code: "DUPLICATE_NAME", name: "Ali" } } })).toBe("Ali");
    expect(duplicateFromServer({ response: { status: 400, data: "bad" } })).toBe(null);
    expect(duplicateFromServer({ response: { status: 409 } })).toBe(null);
  });
});
