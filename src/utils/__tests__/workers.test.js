import { describe, expect, it } from "vitest";
import {
  balanceState, emptyWorker, monthGrid, owedWages, shiftMonth, toWorkerRequests,
  validateWorkerPay, validateWorkers, workerPayFields, workerStatementText,
} from "../projects/workers";

const row = (patch) => ({ ...emptyWorker("SEK"), name: "Ali", rate: "500", ...patch });

describe("validateWorkers", () => {
  it("accepts a daily worker with a rate", () => {
    expect(validateWorkers([row()])).toBe("");
  });
  it("needs a start date and 1-31 work days for a monthly worker", () => {
    expect(validateWorkers([row({ payType: "MONTHLY" })])).toBe("workers.validation.start");
    expect(validateWorkers([row({ payType: "MONTHLY", startDate: "2026-12-01", workDaysPerMonth: "40" })]))
      .toBe("workers.validation.workDays");
  });
  it("needs no rate for a per-job worker, but a price for each job", () => {
    expect(validateWorkers([row({ payType: "FIXED", rate: "", jobs: [] })])).toBe("");
    expect(validateWorkers([row({ payType: "FIXED", jobs: [{ id: "", description: "Paint", amount: "", doneDate: "" }] })]))
      .toBe("workers.validation.jobAmount");
  });
  it("refuses an end date before the start", () => {
    expect(validateWorkers([row({ startDate: "2026-12-10", endDate: "2026-12-01" })])).toBe("workers.validation.end");
  });
});

describe("toWorkerRequests", () => {
  it("sends only the fields of the pay type", () => {
    const [daily] = toWorkerRequests([row({ workDaysPerMonth: "26", jobs: [{ id: "", description: "x", amount: "1", doneDate: "" }] })]);
    expect(daily).toMatchObject({ id: null, rate: 500, workDaysPerMonth: null, jobs: [], phone: null });
    const [fixed] = toWorkerRequests([row({ payType: "FIXED", jobs: [{ id: "", description: " Paint ", amount: "300", doneDate: "" }] })]);
    expect(fixed).toMatchObject({ rate: null, jobs: [{ id: null, description: "Paint", amount: 300, doneDate: null }] });
  });
});

describe("worker payment fields", () => {
  it("settles its own amount in the worker's currency", () => {
    expect(workerPayFields({ workerId: "w1", settledAmount: "9" }, "SEK", "SEK")).toEqual({ workerId: "w1", settledAmount: null });
    expect(validateWorkerPay({ workerId: "w1" }, "SEK", "SEK")).toBe("");
  });
  it("needs the settled amount in another currency", () => {
    expect(validateWorkerPay({ workerId: "w1", settledAmount: "" }, "SEK", "USD")).toBe("workers.validation.settled");
    expect(workerPayFields({ workerId: "w1", settledAmount: "1050" }, "SEK", "USD")).toEqual({ workerId: "w1", settledAmount: 1050 });
  });
  it("clears both without a worker", () => {
    expect(workerPayFields({ workerId: "" }, "SEK", "USD")).toEqual({ workerId: null, settledAmount: null });
  });
});

describe("balances", () => {
  it("names the state of a balance", () => {
    expect(balanceState(10)).toBe("owed");
    expect(balanceState(0)).toBe("settled");
    expect(balanceState(-5)).toBe("advance");
  });
  it("adds what is owed per currency and skips advances", () => {
    const project = { workerBalances: [
      { workerId: "a", currency: "SEK", balance: 100.1 },
      { workerId: "b", currency: "SEK", balance: 0.2 },
      { workerId: "c", currency: "USD", balance: -50 },
    ] };
    expect(owedWages(project)).toEqual([{ currency: "SEK", amount: 100.3 }]);
  });
});

describe("calendar", () => {
  it("lays December 2026 out from Monday", () => {
    const weeks = monthGrid("2026-12", 1);
    expect(weeks[0][0]).toBe(null); // 1 Dec 2026 is a Tuesday
    expect(weeks[0][1]).toBe("2026-12-01");
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    weeks.forEach((w) => expect(w).toHaveLength(7));
  });
  it("starts on Saturday when asked", () => {
    expect(monthGrid("2026-12", 6)[0][3]).toBe("2026-12-01");
  });
  it("moves across years", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});

describe("workerStatementText", () => {
  it("lists the months, what was paid and the balance", () => {
    const t = (key, v = {}) => `${key}${Object.keys(v).length ? JSON.stringify(v) : ""}`;
    const text = workerStatementText({
      worker: { name: "Ali", payType: "MONTHLY", currency: "SEK" },
      balance: { due: 9000, paid: 8000, balance: 1000, monthSoFar: 2000,
        months: [{ month: "2026-11", wage: 9000, deductedDays: ["2026-11-03"] }] },
      project: { name: "Villa" },
      money: (a, c) => `${a} ${c}`,
      t,
    });
    expect(text).toContain("2026-11: 9000 SEK");
    expect(text).toContain('"days":"3"');
    expect(text).toContain("workers.monthSoFar: 2000 SEK");
    expect(text).toContain("workers.state.owed: 1000 SEK");
  });
});