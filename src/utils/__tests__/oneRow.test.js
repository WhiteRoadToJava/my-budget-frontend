import { describe, expect, it } from "vitest";
import { changeRow, rowIndex, startRows, withoutRow } from "../lists/oneRow";

const rows = [{ id: "a", name: "Ali" }, { id: "b", name: "Omar" }];
const empty = () => ({ id: "", name: "" });

describe("editing one row of a list", () => {
  it("adds a new row at the end and changes only it", () => {
    const start = startRows(rows, null, empty);
    const i = rowIndex(start, null);
    expect(i).toBe(2);
    expect(changeRow(start, i, "name", "Sami").map((r) => r.name)).toEqual(["Ali", "Omar", "Sami"]);
  });

  it("edits one row, keeps the others, and can leave it out", () => {
    const start = startRows(rows, "a", empty);
    const i = rowIndex(start, "a");
    expect(changeRow(start, i, "name", "Ali Hassan").map((r) => r.name)).toEqual(["Ali Hassan", "Omar"]);
    expect(withoutRow(start, i).map((r) => r.id)).toEqual(["b"]);
  });
});
