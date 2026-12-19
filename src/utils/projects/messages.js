// Messages between a project's worker and its owner (phase 5B part B). Pure helpers.

export const MAX_MESSAGE = 1000;

// "" or an i18n key
export const validateMessage = (text) => {
  const value = String(text ?? "").trim();
  if (!value) return "workMessages.validation.empty";
  if (value.length > MAX_MESSAGE) return "workMessages.validation.long";
  return "";
};

// the request of a new message; objection = { aboutType: "DAY", aboutDate } or { aboutType: "PAYMENT", aboutPaymentId }
export const messageRequest = (text, objection) =>
  objection
    ? { text: String(text).trim(), kind: "OBJECTION", aboutType: objection.aboutType,
      aboutDate: objection.aboutDate ?? null, aboutPaymentId: objection.aboutPaymentId ?? null }
    : { text: String(text).trim(), kind: "MESSAGE" };

// what an objection is about, for its label: { key, values }
export const aboutLabel = (message, payments = []) => {
  if (message?.kind !== "OBJECTION") return null;
  if (message.aboutType === "DAY") return { key: "workMessages.aboutDay", values: { date: message.aboutDate } };
  const payment = payments.find((p) => p.id === message.aboutPaymentId);
  return payment
    ? { key: "workMessages.aboutPayment", values: { date: payment.date ?? "" } }
    : { key: "workMessages.aboutAPayment", values: {} };
};

// inbox rows by worker id: { unread, openObjections }
export const inboxByWorker = (inbox = []) => Object.fromEntries(inbox.map((i) => [i.workerId, i]));

// the open objections of a thread (the owner resolves them)
export const openObjections = (messages = []) =>
  messages.filter((m) => m.kind === "OBJECTION" && m.status === "OPEN");

// "18 Dec, 14:05" in the user's language
export const messageTime = (iso, language) => {
  if (!iso) return "";
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return "";
  return at.toLocaleString(language, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
};

// the worker's payments as the owner sees them (for the label of a payment objection)
export const workerPayments = (transactions = [], projectId, workerId) =>
  transactions
    .filter((t) => t.projectId === projectId && t.workerId === workerId && t.type === "expense" && !t.reversal)
    .map((t) => ({ id: t.id, date: String(t.createdAt ?? "").slice(0, 10) }));