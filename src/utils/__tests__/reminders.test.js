import { describe, expect, it } from "vitest";
import { clientReminderText, daysUntil, dueState, lastPayment, owedAmounts, reminderLink } from "../projects/reminders";

const NOW = new Date(2026, 11, 8, 15, 0);
const client = (dueDate, amounts) => ({ name: "Ali", phone: "+46 70-123 45 67", dueDate, amounts });
const owes = [{ currency: "USD", due: 1200 }, { currency: "SEK", due: 0 }, { currency: "EUR", due: -5 }];

describe("due dates", () => {
  it("counts days from today", () => {
    expect(daysUntil("2026-12-08", NOW)).toBe(0);
    expect(daysUntil("2026-12-10", NOW)).toBe(2);
    expect(daysUntil("2026-12-01", NOW)).toBe(-7);
    expect(daysUntil(null, NOW)).toBeNull();
  });
  it("says how urgent it is, only while he owes", () => {
    expect(dueState(client("2026-12-07", owes), NOW)).toBe("late");
    expect(dueState(client("2026-12-08", owes), NOW)).toBe("today");
    expect(dueState(client("2026-12-11", owes), NOW)).toBe("soon");
    expect(dueState(client("2026-12-20", owes), NOW)).toBe("later");
    expect(dueState(client("2026-12-07", [{ currency: "USD", due: 0 }]), NOW)).toBeNull();
    expect(dueState(client(null, owes), NOW)).toBeNull();
  });
  it("keeps only what is owed", () => {
    expect(owedAmounts(client(null, owes))).toEqual([{ currency: "USD", due: 1200 }]);
  });
});

describe("the message", () => {
  const t = (key, v = {}) => `${key}${Object.keys(v).length ? ` ${JSON.stringify(v)}` : ""}`;
  const money = (n, c) => `${n} ${c}`;
  const day = (d) => String(d).slice(0, 10);

  it("has the amount, the last payment and the due date", () => {
    const text = clientReminderText({
      client: client("2026-12-10", owes), projectName: "Digger",
      payment: { amount: 300, currency: "USD", date: "2026-11-20" }, money, day, t, now: NOW,
    });
    expect(text.split("\n")).toEqual([
      'reminder.hello {"name":"Ali"}',
      'reminder.owed {"project":"Digger","amount":"1200 USD"}',
      'reminder.lastPayment {"amount":"300 USD","date":"2026-11-20"}',
      'reminder.due {"date":"2026-12-10"}',
      "reminder.thanks",
    ]);
  });
  it("says the date has passed, and leaves out what is unknown", () => {
    const text = clientReminderText({ client: client("2026-12-01", owes), projectName: "P", payment: null, money, day, t, now: NOW });
    expect(text).toContain("reminder.wasDue");
    expect(text).not.toContain("lastPayment");
  });
  it("finds the newest payment and builds the link", () => {
    expect(lastPayment([
      { kind: "payment", date: "2026-11-01", amount: 1 },
      { kind: "sale", date: "2026-12-01", amount: 9 },
      { kind: "payment", date: "2026-11-20", amount: 2 },
    ]).amount).toBe(2);
    expect(lastPayment([])).toBeNull();
    expect(reminderLink("+46 70-123 45 67", "hi you")).toBe("https://wa.me/46701234567?text=hi%20you");
    expect(reminderLink("", "x")).toBe("https://wa.me/?text=x");
  });
});
