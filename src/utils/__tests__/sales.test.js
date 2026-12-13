import { describe, it, expect } from "vitest";
import {
  clientFields, clientStatementRows, emptySaleForm, expectedShares, saleAmount, saleTitle, toClientRequests,
  toItemRequests, toSaleRequest, purchaseFields, validatePurchase, hasStock, paymentFor, saleStatuses, validatePaidNow, validateClientPayment, validateClients, validateItems, validateSaleForm, withItem,
} from "../projects/sales";

const t = (key) => ({ "sales.units.HOUR": "hour" }[key] ?? key);
const TODAY = "2026-12-01";

describe("clients and items", () => {
  it("checks and cleans the clients", () => {
    expect(validateClients([{ name: " " }])).toBe("sales.validation.clientName");
    expect(validateClients([{ name: "Ali", phone: "0700" }])).toBe("");
    expect(toClientRequests([{ id: "", name: " Ali ", phone: "", notes: "" }]))
      .toEqual([{ id: null, name: "Ali", phone: null, notes: null, dueDate: null }]);
    expect(toClientRequests([{ id: "c1", name: "Ali", dueDate: "2026-12-20" }])[0].dueDate).toBe("2026-12-20");
  });

  it("an item needs a currency, and its own word for the unit OTHER", () => {
    expect(validateItems([{ name: "Can", unit: "OTHER", unitLabel: "", currency: "SEK" }])).toBe("sales.validation.unitLabel");
    expect(validateItems([{ name: "Hour", unit: "HOUR", currency: "" }])).toBe("sales.validation.currency");
    expect(toItemRequests([{ id: "", name: "Hour", unit: "HOUR", unitLabel: "x", currency: "SEK", price: "450" }]))
      .toEqual([{ id: null, name: "Hour", unit: "HOUR", unitLabel: null, currency: "SEK", price: 450, trackStock: false }]);
  });
});

describe("a sale line", () => {
  const hour = { id: "i1", name: "Digging", unit: "HOUR", currency: "SEK", price: 450 };

  it("an item fills its price and currency; the amount is quantity × price", () => {
    const form = withItem({ ...emptySaleForm(null, TODAY, { clientId: "c1" }), quantity: "3.5" }, hour);
    expect(form.unitPrice).toBe("450");
    expect(form.currency).toBe("SEK");
    expect(saleAmount(form)).toBe(1575);
    expect(validateSaleForm(form, TODAY)).toBe("");
    expect(toSaleRequest(form)).toMatchObject({ clientId: "c1", itemId: "i1", quantity: 3.5, unitPrice: 450 });
  });

  it("a quick sale needs a description; no future date", () => {
    const form = { ...emptySaleForm(null, TODAY, { clientId: "c1", currency: "SEK" }), unitPrice: "200" };
    expect(validateSaleForm(form, TODAY)).toBe("sales.validation.description");
    expect(validateSaleForm({ ...form, description: "Soil", date: "2026-12-02" }, TODAY)).toBe("sales.validation.future");
    expect(validateSaleForm({ ...form, clientId: "" }, TODAY)).toBe("sales.validation.client");
  });

  it("shows the item and quantity, or the description", () => {
    expect(saleTitle({ itemId: "i1", quantity: 3 }, [hour], t)).toBe("Digging · 3 hour");
    expect(saleTitle({ description: "Soil" }, [hour], t)).toBe("Soil");
  });
});

describe("payments and numbers", () => {
  it("settles in the income's currency unless another one is chosen", () => {
    expect(clientFields({ clientId: "c1", settledCurrency: "SEK", settledAmount: "9" }, "SEK"))
      .toEqual({ clientId: "c1", settledAmount: null, settledCurrency: null });
    expect(clientFields({ clientId: "c1", settledCurrency: "EUR", settledAmount: "9" }, "SEK"))
      .toEqual({ clientId: "c1", settledAmount: 9, settledCurrency: "EUR" });
    expect(clientFields({ clientId: "" }, "SEK").clientId).toBeNull();
    expect(validateClientPayment({ clientId: "c1", settledCurrency: "EUR", settledAmount: "" }, "SEK"))
      .toBe("sales.validation.settled");
  });

  it("expected share from the sales profit", () => {
    expect(expectedShares({ share: 25 }, [{ currency: "SEK", salesProfit: 1001 }]))
      .toEqual([{ currency: "SEK", amount: 250.25 }]);
  });

  it("a client's statement: his sales and payments, oldest first, cancelled left out", () => {
    const rows = clientStatementRows({
      projectId: "p1", clientId: "c1", t, items: [],
      sales: [{ id: "s1", clientId: "c1", date: "2026-11-20", description: "Soil", amount: 500, currency: "SEK" },
        { id: "s2", clientId: "c2", date: "2026-11-20", description: "X", amount: 1, currency: "SEK" }],
      transactions: [
        { id: "t1", type: "incomse", projectId: "p1", clientId: "c1", createdAt: "2026-11-25T10:00", amount: 40,
          currency: "EUR", settledAmount: 450, settledCurrency: "SEK" },
        { id: "t2", type: "incomse", projectId: "p1", clientId: "c1", createdAt: "2026-11-10T10:00", amount: 9,
          currency: "SEK", cancelled: true },
      ],
    });
    expect(rows.map((r) => [r.kind, r.amount, r.currency])).toEqual([["sale", 500, "SEK"], ["payment", 450, "SEK"]]);
  });
});

describe("stock bought by an expense", () => {
  it("needs units, and the cost in the item's currency when the money went out in another", () => {
    expect(validatePurchase({ itemId: "" }, "SEK", "SEK")).toBe("");
    expect(validatePurchase({ itemId: "oil", quantity: "" }, "SEK", "SEK")).toBe("sales.validation.boughtQuantity");
    expect(validatePurchase({ itemId: "oil", quantity: "40" }, "SEK", "USD")).toBe("sales.validation.cost");
    expect(purchaseFields({ itemId: "oil", quantity: "40", costAmount: "9" }, "SEK", "SEK"))
      .toEqual({ itemId: "oil", quantity: 40, costAmount: null });
    expect(purchaseFields({ itemId: "oil", quantity: "40", costAmount: "4000" }, "SEK", "USD"))
      .toEqual({ itemId: "oil", quantity: 40, costAmount: 4000 });
    expect(purchaseFields({ itemId: "" }, "SEK", "SEK").itemId).toBeNull();
  });

  it("knows when a project has stock to show", () => {
    expect(hasStock({ stock: [{ trackStock: false, bought: 0 }] })).toBe(false);
    expect(hasStock({ stock: [{ trackStock: false, bought: 3 }] })).toBe(true);
  });
});

describe("a part paid", () => {
  it("paid now: all of it, or the part written", () => {
    const sale = { amount: 1800, currency: "SEK", clientId: "c1" };
    expect(paymentFor(sale, { projectId: "p1", accountId: "a", category: "x" }).amount).toBe(1800);
    expect(paymentFor(sale, { projectId: "p1", accountId: "a", category: "x", paidAmount: "1000" }).amount).toBe(1000);
    const form = { paidNow: true, quantity: "1", unitPrice: "1800" };
    expect(validatePaidNow({ ...form, paidAmount: "" })).toBe("");
    expect(validatePaidNow({ ...form, paidAmount: "0" })).toBe("sales.validation.paidAmount");
    expect(validatePaidNow({ ...form, paidAmount: "2000" })).toBe("sales.validation.paidTooMuch");
  });

  it("the client's payments go to his oldest lines first", () => {
    const sales = [
      { id: "s2", clientId: "c1", date: "2026-11-25", amount: 1800, currency: "SEK" },
      { id: "s1", clientId: "c1", date: "2026-11-20", amount: 1000, currency: "SEK" },
      { id: "s3", clientId: "c1", date: "2026-11-26", amount: 500, currency: "SEK" },
      { id: "s4", clientId: "c2", date: "2026-11-20", amount: 100, currency: "SEK" },
    ];
    const pay = (id, amount, extra = {}) =>
      ({ id, type: "incomse", projectId: "p1", clientId: "c1", amount, currency: "SEK", ...extra });
    const statuses = saleStatuses(sales, [pay("t1", 2000), pay("t2", 999, { cancelled: true }),
      pay("t3", 40, { currency: "EUR", settledAmount: 300, settledCurrency: "SEK" })], "p1");
    expect(statuses.s1).toEqual({ paid: 1000, left: 0, status: "paid" });
    expect(statuses.s2).toEqual({ paid: 1300, left: 500, status: "partial" });
    expect(statuses.s3.status).toBe("unpaid");
    expect(statuses.s4.status).toBe("unpaid");
  });
});
