import { describe, it, expect } from "vitest";
import {
  evenShares, partnerRowKind, rowPartner, partnerRowsOf, partnerStatementRows, roleForTransfer, sharesTotal,
  toPartnerRequests, validatePartners,
} from "../projects/partners";
import en from "../../locales/en/translation.json";
import ar from "../../locales/ar/translation.json";
import sv from "../../locales/sv/translation.json";

const row = (name, share) => ({ id: "", name, accountId: "", share: String(share) });

describe("partners form", () => {
  it("needs names and shares adding up to 100", () => {
    expect(validatePartners([])).toBe("");
    expect(validatePartners([row("Ahmad", 50), row("Khaled", 50)])).toBe("");
    expect(validatePartners([row(" ", 100)])).toBe("partners.validation.nameRequired");
    expect(validatePartners([row("A", 0)])).toBe("partners.validation.shareRange");
    expect(validatePartners([row("A", 50), row("B", 40)])).toBe("partners.validation.total");
    expect(sharesTotal([row("A", 33.33), row("B", 33.33), row("C", 33.34)])).toBe(100);
  });

  it("splits evenly with the rounding on the last", () => {
    expect(evenShares(3)).toEqual([33.33, 33.33, 33.34]);
    expect(evenShares(4)).toEqual([25, 25, 25, 25]);
    expect(evenShares(0)).toEqual([]);
  });

  it("goes to and from the server", () => {
    expect(toPartnerRequests([{ id: "", name: " Ahmad ", accountId: "", share: "50" }]))
      .toEqual([{ id: null, name: "Ahmad", accountId: null, share: 50 }]);
    expect(partnerRowsOf({ partners: [{ id: "a", name: "Ahmad", accountId: null, share: 50 }] }))
      .toEqual([{ id: "a", name: "Ahmad", accountId: "", share: "50" }]);
  });
});

describe("partner rows", () => {
  it("guesses the transfer's role from the partner's account", () => {
    const ahmad = { id: "a", accountId: "acc-a" };
    expect(roleForTransfer(ahmad, "acc-a", "cash")).toBe("CAPITAL");
    expect(roleForTransfer(ahmad, "cash", "acc-a")).toBe("DISTRIBUTION");
    expect(roleForTransfer(ahmad, "cash", "bank")).toBe("");
    expect(roleForTransfer({ id: "k" }, "acc-a", "cash")).toBe("");
  });

  it("says what a row is for the partner", () => {
    expect(partnerRowKind({ type: "transfer", partnerRole: "CAPITAL" })).toBe("capital");
    expect(partnerRowKind({ type: "transfer", partnerRole: "DISTRIBUTION" })).toBe("received");
    expect(partnerRowKind({ type: "expense" })).toBe("capital");
    expect(partnerRowKind({ type: "incomse" })).toBe("received");
  });

  it("lists one partner's rows of one project, oldest first", () => {
    const at = (day) => `2026-11-${day}T10:00:00`;
    const rows = [
      { id: 1, type: "in-transfer", partnerRole: "DISTRIBUTION", projectId: "p", partnerId: "a", createdAt: at(20) },
      { id: 2, type: "expense", projectId: "p", partnerId: "k", createdAt: at("01") },
      { id: 3, type: "out-transfer", partnerRole: "CAPITAL", projectId: "p", partnerId: "a", createdAt: at("02") },
      { id: 4, type: "expense", projectId: "q", partnerId: "a", createdAt: at("03") },
      // the other side of the capital transfer, a fee, a cancelled row: not his
      { id: 5, type: "in-transfer", partnerRole: "CAPITAL", projectId: "p", partnerId: "a", createdAt: at("02") },
      { id: 6, type: "transfer-fee-out", partnerRole: "CAPITAL", projectId: "p", partnerId: "a", createdAt: at("02") },
      { id: 7, type: "expense", cancelled: true, projectId: "p", partnerId: "a", createdAt: at("05") },
    ];
    expect(partnerStatementRows(rows, "p", "a").map((r) => r.id)).toEqual([3, 1]);
  });

  it.each([["en", en], ["ar", ar], ["sv", sv]])("%s names both roles", (_, json) => {
    expect(json.partners.roles.CAPITAL).toBeTruthy();
    expect(json.partners.roles.DISTRIBUTION).toBeTruthy();
  });
});





describe("partner statement text", () => {
  it("has his numbers and his lines", async () => {
    const { partnerStatementText } = await import("../projects/partners");
    const text = partnerStatementText({
      projectName: "Land",
      partner: { name: "Ahmad", share: 50, amounts: [{ currency: "USD", capital: 3000, profitShare: 1000, received: 4500, due: -500 }] },
      rows: [{ type: "out-transfer", partnerRole: "CAPITAL", amount: 3000, currency: "USD", createdAt: "2026-11-02", description: "his part" }],
      money: (a, c) => `${a} ${c}`,
      day: (d) => d,
      t: (key, v) => (v ? `${key}:${JSON.stringify(v)}` : key),
    });
    expect(text.split("\n")).toEqual([
      "partners.statementTitle: Ahmad",
      "partners.project: Land",
      'partners.shareOf:{"share":50}',
      "",
      "— USD —",
      "partners.capital: 3000 USD",
      "partners.profitShare: 1000 USD",
      "partners.received: 4500 USD",
      "partners.overpaid: 500 USD",
      "",
      "partners.movements:",
      "2026-11-02  partners.kinds.capital  3000 USD · his part",
    ]);
  });
});



describe("partners across projects", () => {
  it("groups one person by his account, else by his name, and adds his money per currency", async () => {
    const { partnersAcrossProjects } = await import("../projects/partners");
    const usd = (capital, due) => ({ currency: "USD", capital, profitShare: 100, received: 0, due });
    const people = partnersAcrossProjects([
      { id: "land", name: "Land", status: "ACTIVE",
        partners: [{ id: "a1", name: "Ahmad", accountId: "acc-a", share: 50, amounts: [usd(3000, 3100)] },
          { id: "k1", name: "Khaled", accountId: null, share: 50, amounts: [usd(1000, 1100)] }] },
      { id: "car", name: "Car", status: "CLOSED",
        partners: [{ id: "a2", name: "Ahmad A.", accountId: "acc-a", share: 30, amounts: [usd(500, 600), { currency: "SEK", capital: 0, profitShare: 0, received: 200, due: -200 }] },
          { id: "k2", name: " khaled ", accountId: null, share: 70, amounts: [] }] },
    ]);
    expect(people.map((p) => [p.name, p.projects.length])).toEqual([["Ahmad", 2], ["Khaled", 2]]);
    expect(people[0].totals).toEqual([
      { currency: "USD", capital: 3500, profitShare: 200, received: 0, due: 3700 },
      { currency: "SEK", capital: 0, profitShare: 0, received: 200, due: -200 },
    ]);
    expect(people[0].projects[1]).toMatchObject({ projectId: "car", closed: true, share: 30 });
  });
});
describe("rowPartner", () => {
  const project = { id: "p1", partners: [{ id: "a", name: "Abbas" }, { id: "b", name: "Altaha" }] };

  it("names the partner and what the row is for him", () => {
    expect(rowPartner({ type: "incomse", partnerId: "a" }, project)).toEqual({ kind: "took", name: "Abbas" });
    expect(rowPartner({ type: "expense", partnerId: "b" }, project)).toEqual({ kind: "paid", name: "Altaha" });
    expect(rowPartner({ type: "out-transfer", partnerId: "a", partnerRole: "CAPITAL" }, project))
      .toEqual({ kind: "capital", name: "Abbas" });
    expect(rowPartner({ type: "in-transfer", partnerId: "b", partnerRole: "DISTRIBUTION" }, project))
      .toEqual({ kind: "distribution", name: "Altaha" });
  });

  it("gives no partner to a row without one, or to the other side of his transfer", () => {
    expect(rowPartner({ type: "expense", projectId: "p1" }, project)).toBeNull();
    expect(rowPartner({ type: "in-transfer", partnerId: "a", partnerRole: "CAPITAL" }, project)).toBeNull();
    expect(rowPartner({ type: "transfer-fee-out", partnerId: "a", partnerRole: "CAPITAL" }, project)).toBeNull();
    expect(rowPartner(null, project)).toBeNull();
  });

  it("keeps the kind when the project is not loaded", () => {
    expect(rowPartner({ type: "incomse", partnerId: "a" }, undefined)).toEqual({ kind: "took", name: null });
  });
});
