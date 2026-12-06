import { describe, it, expect, vi } from "vitest";

// the queue saves in IndexedDB, which the tests do not have
const store = new Map();
vi.mock("idb-keyval", () => ({
  get: vi.fn(async (k) => store.get(k)),
  set: vi.fn(async (k, v) => store.set(k, v)),
  del: vi.fn(async (k) => store.delete(k)),
}));

const {
  addToOutbox, afterSend, echoOf, isNetworkFailure, itemSummary, itemsOf, keepOnlyUser, loadOutbox, makeItem,
  outboxSnapshot, queueKindOf, removeFromOutbox, removeUser, withRecordedTime,
} = await import("../pwa/outbox");
const { accountsWith, pendingRowsOf } = await import("../pwa/outboxOverlay");

const now = new Date(2026, 11, 6, 9, 30, 0);

describe("what can wait in the outbox", () => {
  it("new incomes, expenses, transfers and sales only", () => {
    expect(queueKindOf("post", "/user/incomse/add-incomse")).toBe("income");
    expect(queueKindOf("post", "/user/expense/add-expense")).toBe("expense");
    expect(queueKindOf("post", "/user/transfer/execute")).toBe("transfer");
    expect(queueKindOf("post", "/user/projects/p1/sales")).toBe("sale");
    expect(queueKindOf("put", "/user/projects/p1/sales/s1")).toBeNull();
    expect(queueKindOf("patch", "/user/expense/update-expense/1")).toBeNull();
    expect(queueKindOf("post", "/user/debts")).toBeNull();
  });

  it("knows a broken line from a refusal", () => {
    expect(isNetworkFailure({ code: "ERR_NETWORK" })).toBe(true);
    expect(isNetworkFailure({ response: { status: 400 } })).toBe(false);
    expect(isNetworkFailure({ code: "ERR_CANCELED" })).toBe(false);
  });

  it("keeps the time the row was made", () => {
    expect(withRecordedTime("expense", { amount: 5 }, now).createdAt).toBe("2026-12-06T09:30:00");
    expect(withRecordedTime("expense", { createdAt: "2026-12-01T08:00:00" }, now).createdAt).toBe("2026-12-01T08:00:00");
    expect(withRecordedTime("sale", { quantity: 1 }, now).date).toBe("2026-12-06");
  });

  it("answers the form with what it sent", () => {
    expect(echoOf("sale", { quantity: 3, unitPrice: 2.5, clientId: "c1" }, "k1")).toMatchObject({
      id: "pending-k1", queued: true, amount: 7.5, clientId: "c1",
    });
    expect(itemSummary(makeItem({ kind: "transfer", data: { amountSent: 100, sourceCurrency: "USD" } })))
      .toEqual({ amount: 100, currency: "USD" });
  });
});

describe("after one send", () => {
  it("removes a saved row, stops on trouble, marks a refusal", () => {
    expect(afterSend(201)).toBe("done");
    expect(afterSend(undefined)).toBe("stop");
    [401, 402, 403, 409, 429, 500, 503].forEach((s) => expect(afterSend(s)).toBe("stop"));
    [400, 404, 422].forEach((s) => expect(afterSend(s)).toBe("failed"));
  });
});

describe("the queue on the device", () => {
  it("keeps the order and the rows of each user", async () => {
    await loadOutbox();
    await addToOutbox(makeItem({ kind: "expense", key: "a", user: "sara@mail.se", data: {}, now }));
    await addToOutbox(makeItem({ kind: "income", key: "b", user: "ali@mail.se", data: {}, now }));
    await addToOutbox(makeItem({ kind: "income", key: "c", user: "sara@mail.se", data: {}, now }));
    expect(itemsOf(outboxSnapshot(), "sara@mail.se").map((i) => i.key)).toEqual(["a", "c"]);

    await removeFromOutbox("a");
    expect(outboxSnapshot().map((i) => i.key)).toEqual(["b", "c"]);
    // another user signed in: only their rows stay
    await keepOnlyUser("ali@mail.se");
    expect(outboxSnapshot().map((i) => i.key)).toEqual(["b"]);
    await removeUser("ali@mail.se");
    expect(outboxSnapshot()).toEqual([]);
  });
});

describe("the waiting rows on the screen", () => {
  const accounts = {
    accounts: [
      { id: "a1", name: "Cash", balances: [{ currency: "USD", totalBalance: 100 }, { currency: "SYP", totalBalance: 0 }] },
      { id: "a2", name: "Bank", currency: "SEK", totalBalance: 50 },
    ],
  };

  it("moves the balances of an expense and a transfer", () => {
    const expense = makeItem({ kind: "expense", key: "e", data: { account: { id: "a1" }, currency: "USD", amount: 30 } });
    expect(accountsWith(accounts, expense).accounts[0].balances[0].totalBalance).toBe(70);
    const transfer = makeItem({ kind: "transfer", key: "t", data: {
      sourceAccount: { id: "a1" }, sourceCurrency: "USD", amountSent: 10,
      destinationAccount: { id: "a2" }, destinationCurrency: "SEK", amountReceived: 105,
    } });
    const after = accountsWith(accounts, transfer).accounts;
    expect(after[0].balances[0].totalBalance).toBe(90);
    expect(after[1].totalBalance).toBe(155);
  });

  it("adds waiting rows to the list", () => {
    const income = makeItem({ kind: "income", key: "i", data: {
      account: { id: "a1" }, currency: "USD", amount: 5, createdAt: "2026-12-06T09:30:00",
    } });
    const [row] = pendingRowsOf(income, accounts);
    expect(row).toMatchObject({ pending: true, type: "incomse", amount: 5, sourceAccount: { name: "Cash" } });
    const transfer = makeItem({ kind: "transfer", key: "t", data: {
      sourceAccount: { id: "a1" }, destinationAccount: { id: "a2" }, amountSent: 10, amountReceived: 105,
      sourceCurrency: "USD", destinationCurrency: "SEK",
    } });
    expect(pendingRowsOf(transfer, accounts).map((r) => r.type)).toEqual(["out-transfer", "in-transfer"]);
  });
});
