import { describe, it, expect } from "vitest";
import {
  ALL_PROJECTS, WITHOUT_PROJECTS, budgetUse, emptyProjectForm, filterByProject, pickerProjects,
  projectRows, sortProjects, toProjectRequest, validateProjectForm, PROJECT_KINDS,
} from "../projects/projects";
import en from "../../locales/en/translation.json";
import ar from "../../locales/ar/translation.json";
import sv from "../../locales/sv/translation.json";

const open = { id: "p1", status: "ACTIVE" };
const closed = { id: "p2", status: "CLOSED" };
const rows = [{ id: 1 }, { id: 2, projectId: "p1" }, { id: 3, projectId: "p2" }];

describe("project lists", () => {
  it("offers open projects, and the row's own closed one", () => {
    expect(pickerProjects([open, closed])).toEqual([open]);
    expect(pickerProjects([open, closed], "p2")).toEqual([open, closed]);
  });

  it("puts open projects first", () => {
    expect(sortProjects([closed, open]).map((p) => p.id)).toEqual(["p1", "p2"]);
  });

  it("filters the report: without projects by default, all, or one", () => {
    expect(filterByProject(rows).map((r) => r.id)).toEqual([1]);
    expect(filterByProject(rows, WITHOUT_PROJECTS).map((r) => r.id)).toEqual([1]);
    expect(filterByProject(rows, ALL_PROJECTS).map((r) => r.id)).toEqual([1, 2, 3]);
    expect(filterByProject(rows, "p2").map((r) => r.id)).toEqual([3]);
    expect(projectRows(rows, "p1").map((r) => r.id)).toEqual([2]);
    expect(projectRows(rows, "")).toEqual([]);
  });
});

describe("project form", () => {
  it("checks what the server checks", () => {
    const ok = { ...emptyProjectForm(), name: "Used car" };
    expect(validateProjectForm(ok)).toBe("");
    expect(validateProjectForm({ ...ok, name: "  " })).toBe("projects.validation.nameRequired");
    expect(validateProjectForm({ ...ok, startDate: "2026-11-10", endDate: "2026-11-01" }))
      .toBe("projects.validation.endBeforeStart");
    expect(validateProjectForm({ ...ok, budget: "5000" })).toBe("projects.validation.budgetCurrency");
    expect(validateProjectForm({ ...ok, budget: "-1", budgetCurrency: "USD" })).toBe("projects.validation.budgetPositive");
  });

  it("sends nulls for what is empty", () => {
    expect(toProjectRequest({ ...emptyProjectForm(), name: " Land ", budgetCurrency: "USD" })).toEqual({
      name: "Land", kind: "MIXED", startDate: null, endDate: null, notes: null, budget: null, budgetCurrency: null,
    });
    expect(toProjectRequest({ ...emptyProjectForm(), name: "Car", budget: "5000", budgetCurrency: "USD" }).budget).toBe(5000);
  });

  it("measures the budget in its own currency", () => {
    const project = { budget: 5000, budgetCurrency: "USD", totals: [{ currency: "USD", moneyOut: 1250 }] };
    expect(budgetUse(project)).toEqual({ spent: 1250, budget: 5000, currency: "USD", ratio: 0.25 });
    expect(budgetUse({ budget: null })).toBeNull();
  });

  it.each([["en", en], ["ar", ar], ["sv", sv]])("%s names every kind", (_, json) => {
    for (const kind of PROJECT_KINDS) expect(json.projects.kinds[kind]).toBeTruthy();
  });
});
