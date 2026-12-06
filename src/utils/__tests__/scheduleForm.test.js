import { describe, it, expect } from "vitest";
import {
  dayOf, emptyScheduleForm, formToCreateRequest, formToUpdateRequest, intervalKey, receivedOf,
  scheduleToForm, validateScheduleForm,
} from "../schedules/scheduleForm";

const today = new Date(2026, 11, 6, 1, 0); // 6 Dec 2026, 01:00

const expense = () => ({
  ...emptyScheduleForm("EXPENSE", today),
  name: "Rent", category: "3", sourceAccountId: "a1", sourceCurrency: "SEK", amount: "500",
});
const transfer = () => ({
  ...emptyScheduleForm("TRANSFER", today),
  name: "Savings", sourceAccountId: "a1", sourceCurrency: "USD",
  destinationAccountId: "a2", destinationCurrency: "SEK", amount: "100", rate: "10.5",
});

describe("the schedule form", () => {
  it("starts today, monthly", () => {
    const form = emptyScheduleForm("INCOMSE", today);
    expect(form.day).toBe("2026-12-06");
    expect(form.interval).toBe("MONTHLY");
    expect(intervalKey("WEEKLY")).toBe("scheduleForm.intervals.WEEKLY");
  });

  it("reads the day without moving it by the time zone", () => {
    expect(dayOf("2026-12-10T00:00:00")).toBe("2026-12-10");
    expect(dayOf("2026-12-10T00:00:00.000Z")).toBe("2026-12-10");
    expect(dayOf(null)).toBe("");
  });

  it("fills an edit, and leaves out a category saved as text", () => {
    const schedule = {
      transactionType: "EXPENSE", name: "Rent", category: "rent", amountSend: 500, scheduleInterval: "MONTHLY",
      executionDate: "2027-01-31T00:00:00", sourceAccount: { id: "a1" }, sourceCurrency: "SEK",
    };
    const form = scheduleToForm(schedule, (key) => key === "3");
    expect(form.category).toBe("");
    expect(form.day).toBe("2027-01-31");
    expect(form.amount).toBe("500");
    expect(scheduleToForm({ ...schedule, category: "3" }, (key) => key === "3").category).toBe("3");
  });

  it("checks the fields in order", () => {
    expect(validateScheduleForm(expense(), { today })).toBeNull();
    expect(validateScheduleForm({ ...expense(), name: " " }, { today })).toBe("messages.nameRequired");
    expect(validateScheduleForm({ ...expense(), sourceAccountId: "" }, { today })).toBe("scheduleForm.accountRequired");
    expect(validateScheduleForm({ ...expense(), amount: "0" }, { today })).toBe("messages.amountless");
    expect(validateScheduleForm({ ...expense(), category: "" }, { today })).toBe("messages.categoryRequired");
  });

  it("refuses a past day for a new schedule, not for an edit", () => {
    const past = { ...expense(), day: "2026-12-01" };
    expect(validateScheduleForm(past, { today })).toBe("scheduleForm.noPastDate");
    expect(validateScheduleForm(past, { isNew: false, today })).toBeNull();
  });

  it("checks a transfer: two places and a rate between two currencies", () => {
    expect(validateScheduleForm(transfer(), { today })).toBeNull();
    expect(validateScheduleForm({ ...transfer(), rate: "" }, { today })).toBe("currencies.rateRequired");
    const samePocket = { ...transfer(), destinationAccountId: "a1", destinationCurrency: "USD" };
    expect(validateScheduleForm(samePocket, { today })).toBe("currencies.samePocket");
    expect(validateScheduleForm({ ...transfer(), destinationAccountId: "" }, { today }))
      .toBe("scheduleForm.destinationRequired");
  });

  it("computes what a transfer receives", () => {
    expect(receivedOf(transfer())).toBe(1050);
    expect(receivedOf({ ...transfer(), destinationCurrency: "USD", rate: "" })).toBe(100);
  });

  it("builds the new schedule", () => {
    expect(formToCreateRequest(expense())).toEqual({
      name: "Rent", description: "", category: "3", transactionTypes: ["EXPENSE"], scheduleIntervals: ["MONTHLY"],
      sourceAccountId: "a1", sourceCurrency: "SEK", amountSend: 500,
      nextExecutionDate: "2026-12-06T00:00:00.000Z", isActive: true,
    });
    const t = formToCreateRequest(transfer());
    expect(t.category).toBe("transfer");
    expect(t.exChangeRate).toBe(10.5);
    expect(t.amountReceived).toBe(1050);
  });

  it("builds an edit: accounts and currencies too, no category for a transfer or a debt", () => {
    const e = formToUpdateRequest(expense());
    expect(e.category).toBe("3");
    expect(e.sourceAccountId).toBe("a1");
    expect(e.scheduleIntervalSet).toEqual(["MONTHLY"]);
    const t = formToUpdateRequest(transfer());
    expect(t.category).toBeUndefined();
    expect(t.destinationAccountId).toBe("a2");
    const debt = formToUpdateRequest({ ...expense(), type: "DEBT_PAYMENT" });
    expect(debt.category).toBeUndefined();
    expect(debt.sourceCurrency).toBeUndefined();
  });
});
