import { describe, expect, it } from "vitest";
import {
  aboutLabel, inboxByWorker, messageRequest, openObjections, validateMessage, workerPayments,
} from "../projects/messages";
import { notificationText, notificationTone } from "../notifications/notifications";

describe("message", () => {
  it("is not empty and not too long", () => {
    expect(validateMessage("  ")).toBe("workMessages.validation.empty");
    expect(validateMessage("x".repeat(1001))).toBe("workMessages.validation.long");
    expect(validateMessage(" hi ")).toBe("");
  });

  it("builds a message or an objection", () => {
    expect(messageRequest(" hi ", null)).toEqual({ text: "hi", kind: "MESSAGE" });
    expect(messageRequest("wrong", { aboutType: "DAY", aboutDate: "2026-12-04", label: {} })).toEqual({
      text: "wrong", kind: "OBJECTION", aboutType: "DAY", aboutDate: "2026-12-04", aboutPaymentId: null,
    });
    expect(messageRequest("not 500", { aboutType: "PAYMENT", aboutPaymentId: "e1" }))
      .toMatchObject({ kind: "OBJECTION", aboutType: "PAYMENT", aboutPaymentId: "e1", aboutDate: null });
  });

  it("names what an objection is about", () => {
    expect(aboutLabel({ kind: "MESSAGE" })).toBe(null);
    expect(aboutLabel({ kind: "OBJECTION", aboutType: "DAY", aboutDate: "2026-12-04" }))
      .toEqual({ key: "workMessages.aboutDay", values: { date: "2026-12-04" } });
    expect(aboutLabel({ kind: "OBJECTION", aboutType: "PAYMENT", aboutPaymentId: "e1" }, [{ id: "e1", date: "2026-12-05" }]))
      .toEqual({ key: "workMessages.aboutPayment", values: { date: "2026-12-05" } });
    expect(aboutLabel({ kind: "OBJECTION", aboutType: "PAYMENT", aboutPaymentId: "gone" }, []).key)
      .toBe("workMessages.aboutAPayment");
  });

  it("finds open objections and the inbox of each worker", () => {
    const thread = [
      { id: "1", kind: "OBJECTION", status: "OPEN" },
      { id: "2", kind: "OBJECTION", status: "RESOLVED" },
      { id: "3", kind: "MESSAGE" },
    ];
    expect(openObjections(thread).map((m) => m.id)).toEqual(["1"]);
    expect(inboxByWorker([{ workerId: "w1", unread: 2, openObjections: 1 }]).w1.unread).toBe(2);
  });

  it("lists a worker's payments for the owner (no reversals, no other workers)", () => {
    const transactions = [
      { id: "e1", type: "expense", projectId: "p1", workerId: "w1", createdAt: "2026-12-05T10:00:00" },
      { id: "e2", type: "expense", projectId: "p1", workerId: "w2", createdAt: "2026-12-05T10:00:00" },
      { id: "e3", type: "expense", projectId: "p1", workerId: "w1", reversal: true, createdAt: "2026-12-06" },
      { id: "i1", type: "incomse", projectId: "p1", workerId: "w1", createdAt: "2026-12-06" },
    ];
    expect(workerPayments(transactions, "p1", "w1")).toEqual([{ id: "e1", date: "2026-12-05" }]);
  });
});

describe("notifications of worker messages", () => {
  const t = (key, v) => `${key}:${JSON.stringify(v ?? {})}`;
  it("has a text and a tone for each new type", () => {
    expect(notificationText({ type: "WORKER_MESSAGE", params: { name: "Ali", project: "Villa" } }, t))
      .toBe('notifications.text.workerMessage:{"name":"Ali","project":"Villa"}');
    expect(notificationText({ type: "PROJECT_REPLY", params: { project: "Villa" } }, t))
      .toBe('notifications.text.projectReply:{"project":"Villa"}');
    expect(notificationTone("WORKER_OBJECTION")).toBe("alert");
    expect(notificationTone("OBJECTION_RESOLVED")).toBe("good");
    expect(notificationTone("WORKER_MESSAGE")).toBe("info");
  });
});