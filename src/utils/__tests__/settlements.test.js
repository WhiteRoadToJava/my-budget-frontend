import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  emptySettlementForm, isSettled, settlementRows, suggestSettlements, toSettlementRequest, transferDraftFor,
  unassignedByCurrency, validateSettlementForm,
} from "../projects/settlements";
import { partnerRowKind } from "../projects/partners";

const partner = (id, dues, accountId = null) => ({
  id, name: id.toUpperCase(), accountId, amounts: Object.entries(dues).map(([currency, due]) => ({ currency, due })),
});

describe("suggestSettlements", () => {
  it("the car project: Abbas pays Altaha what is left", () => {
    const partners = [partner("abbas", { SEK: -13575 }), partner("altaha", { SEK: 13575 })];
    expect(suggestSettlements(partners)).toEqual([
      { currency: "SEK", fromPartnerId: "abbas", toPartnerId: "altaha", amount: 13575 },
    ]);
    expect(unassignedByCurrency(partners)).toEqual([]);
  });

  it("keeps each currency apart and uses few payments", () => {
    const partners = [
      partner("a", { SEK: -300, USD: 50 }),
      partner("b", { SEK: 100, USD: -50 }),
      partner("c", { SEK: 200 }),
    ];
    expect(suggestSettlements(partners)).toEqual([
      { currency: "SEK", fromPartnerId: "a", toPartnerId: "c", amount: 200 },
      { currency: "SEK", fromPartnerId: "a", toPartnerId: "b", amount: 100 },
      { currency: "USD", fromPartnerId: "b", toPartnerId: "a", amount: 50 },
    ]);
  });

  it("pays only what can be matched when some money belongs to no partner", () => {
    const partners = [partner("a", { SEK: -13575 }), partner("b", { SEK: 13425 })];
    expect(suggestSettlements(partners)).toEqual([
      { currency: "SEK", fromPartnerId: "a", toPartnerId: "b", amount: 13425 },
    ]);
    expect(unassignedByCurrency(partners)).toEqual([{ currency: "SEK", amount: -150 }]);
  });

  it("suggests nothing when all is settled", () => {
    const partners = [partner("a", { SEK: 0 }), partner("b", { SEK: 0.004 })];
    expect(suggestSettlements(partners)).toEqual([]);
    expect(isSettled(partners)).toBe(true);
    expect(isSettled([partner("a", {})])).toBe(false);
    expect(isSettled([])).toBe(false);
  });
});

describe("the form", () => {
  const today = "2026-12-08";
  const ok = { ...emptySettlementForm(today, { fromPartnerId: "a", toPartnerId: "b", amount: 10, currency: "SEK" }) };

  it("starts from a suggestion", () => {
    expect(ok.amount).toBe("10");
    expect(ok.date).toBe(today);
    expect(validateSettlementForm(ok, today)).toBe("");
  });

  it("checks what the server checks", () => {
    expect(validateSettlementForm({ ...ok, toPartnerId: "" }, today)).toBe("settlements.validation.partners");
    expect(validateSettlementForm({ ...ok, toPartnerId: "a" }, today)).toBe("settlements.validation.samePartner");
    expect(validateSettlementForm({ ...ok, amount: "0" }, today)).toBe("settlements.validation.amount");
    expect(validateSettlementForm({ ...ok, amount: "0.001" }, today)).toBe("settlements.validation.amount");
    expect(validateSettlementForm({ ...ok, currency: "" }, today)).toBe("settlements.validation.currency");
    expect(validateSettlementForm({ ...ok, date: "2026-12-09" }, today)).toBe("settlements.validation.future");
    expect(validateSettlementForm({ ...ok, note: "x".repeat(501) }, today)).toBe("settlements.validation.note");
  });

  it("sends a rounded amount and no empty note", () => {
    expect(toSettlementRequest({ ...ok, amount: "13425.004", note: "  " })).toEqual({
      fromPartnerId: "a", toPartnerId: "b", amount: 13425, currency: "SEK", date: today, note: null,
    });
  });
});

describe("statement rows and the transfer", () => {
  const settlements = [
    { id: "s1", fromPartnerId: "a", toPartnerId: "b", amount: 100, currency: "SEK", date: "2026-12-08", note: "cash" },
    { id: "s2", fromPartnerId: "c", toPartnerId: "d", amount: 5, currency: "SEK", date: "2026-12-08" },
  ];
  const names = { a: "Abbas", b: "Altaha" };

  it("gives each partner his side", () => {
    const paid = settlementRows(settlements, "a", (id) => names[id]);
    expect(paid).toHaveLength(1);
    expect(paid[0]).toMatchObject({ kind: "settlementPaid", amount: 100, description: "Altaha · cash" });
    expect(partnerRowKind(paid[0])).toBe("settlementPaid");
    expect(settlementRows(settlements, "b", (id) => names[id])[0]).toMatchObject({
      kind: "settlementReceived", description: "Abbas · cash",
    });
    expect(settlementRows(settlements, "x")).toEqual([]);
  });

  it("fills the transfer with the partners' accounts", () => {
    const partners = [partner("a", {}, "acc-a"), partner("b", {})];
    expect(transferDraftFor(settlements[0], partners, "Settlement")).toEqual({
      sourceAccount: { id: "acc-a" }, destinationAccount: { id: "" }, sourceCurrency: "SEK", destinationCurrency: "SEK",
      amountSent: 100, exChangeRate: 1, amountReceived: 100, description: "Settlement",
    });
  });
});

describe("texts", () => {
  it.each(["ar", "en", "sv"])("are written in %s", (lang) => {
    const d = JSON.parse(readFileSync(new URL(`../../locales/${lang}/translation.json`, import.meta.url), "utf8"));
    for (const key of ["title", "hint", "from", "to", "summary", "withTransfer", "settleUp", "suggestion", "allSettled",
      "unassigned", "recorded", "paidTo", "transferDescription", "errorSave"]) {
      expect(d.settlements[key], key).toBeTruthy();
    }
    for (const key of ["partners", "samePartner", "amount", "currency", "future", "note"]) {
      expect(d.settlements.validation[key], key).toBeTruthy();
    }
    expect(d.partners.kinds.settlementPaid).toBeTruthy();
    expect(d.partners.kinds.settlementReceived).toBeTruthy();
  });
});
