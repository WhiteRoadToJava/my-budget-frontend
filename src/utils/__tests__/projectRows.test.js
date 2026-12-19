import { describe, expect, it } from "vitest";
import { filterProjectRows, normalizeRowsFilter, personLabels, rowKinds } from "../projects/projectRows";

const project = {
  partners: [{ id: "p1", name: "Ali" }, { id: "p2", name: "Omar" }],
  workers: [{ id: "w1", name: "Sami" }],
  clients: [],
};

const rows = [
  { id: "1", type: "expense", amount: 100, description: "Paint", partnerId: "p1", createdAt: "2026-12-01T10:00:00" },
  { id: "2", type: "expense", amount: 50, description: "Wage", workerId: "w1", createdAt: "2026-12-02T10:00:00" },
  { id: "3", type: "incomse", amount: 500, description: "Car sold", clientId: "c1", createdAt: "2026-12-03T10:00:00" },
  { id: "4", type: "in-transfer", amount: 300, description: "Capital", partnerId: "p2", createdAt: "2026-11-03T10:00:00" },
];

const ids = (list) => list.map((t) => t.id);

describe("project rows filter", () => {
  it("shows person chips only when the project has such people", () => {
    expect(rowKinds(project)).toEqual(["all", "partner", "worker", "expense", "income"]);
  });

  it("filters by kind and by person", () => {
    expect(ids(filterProjectRows(rows, { kind: "all" }))).toEqual(["1", "2", "3", "4"]);
    expect(ids(filterProjectRows(rows, { kind: "expense" }))).toEqual(["1", "2"]);
    expect(ids(filterProjectRows(rows, { kind: "income" }))).toEqual(["3"]);
    expect(ids(filterProjectRows(rows, { kind: "partner" }))).toEqual(["1", "4"]);
    expect(ids(filterProjectRows(rows, { kind: "partner", person: "p2" }))).toEqual(["4"]);
    expect(ids(filterProjectRows(rows, { kind: "worker", person: "w1" }))).toEqual(["2"]);
  });

  it("searches inside the chosen kind", () => {
    expect(ids(filterProjectRows(rows, { kind: "partner", query: "capi" }))).toEqual(["4"]);
    expect(ids(filterProjectRows(rows, { kind: "worker", query: "paint" }))).toEqual([]);
  });

  it("drops a kind or a person from the address bar that the project does not have", () => {
    expect(normalizeRowsFilter(project, { kind: "client", person: "c1" })).toEqual({ kind: "all", person: "" });
    expect(normalizeRowsFilter(project, { kind: "partner", person: "gone" })).toEqual({ kind: "partner", person: "" });
    expect(normalizeRowsFilter(project, { kind: "worker", person: "w1" })).toEqual({ kind: "worker", person: "w1" });
    expect(normalizeRowsFilter(project, { kind: "nonsense" })).toEqual({ kind: "all", person: "" });
  });

  it("gives two people with the same name different labels", () => {
    expect(personLabels([{ id: "a", name: "Ali" }, { id: "b", name: "Omar" }, { id: "c", name: "Ali" }]))
      .toEqual([{ id: "a", label: "Ali" }, { id: "b", label: "Omar" }, { id: "c", label: "Ali (2)" }]);
  });
});
