import { describe, it, expect } from "vitest";
import {
  evenShares, partnerRowKind, partnerRowsOf, partnerStatementRows, roleForTransfer, sharesTotal,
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
