// Reminding a project client over WhatsApp: what he owes, his due date, the message.
// Pure: the page gives the texts (t), the money format and the day format.

// the currencies he still owes in (paid ahead or settled ones are left out)
export const owedAmounts = (client) => (client?.amounts ?? []).filter((a) => Number(a.due) > 0.004);

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// "2026-12-10" -> days from today (negative = past); null without a date
export const daysUntil = (dueDate, now = new Date()) => {
  if (!dueDate) return null;
  const [y, m, d] = String(dueDate).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return Math.round((new Date(y, m - 1, d) - startOfDay(now)) / 86400000);
};

// how the due date looks: "late" (past and still owes), "today", "soon" (3 days or less), "later";
// null when there is no date or nothing is owed
export const dueState = (client, now = new Date()) => {
  const days = daysUntil(client?.dueDate, now);
  if (days === null || owedAmounts(client).length === 0) return null;
  if (days < 0) return "late";
  if (days === 0) return "today";
  if (days <= 3) return "soon";
  return "later";
};

// his last payment in the statement rows (newest by date), or null
export const lastPayment = (rows = []) =>
  rows.filter((r) => r.kind === "payment")
    .reduce((last, r) => (!last || String(r.date) > String(last.date) ? r : last), null);

// the message: greeting, what he owes, the last payment and the due date when known, thanks
export const clientReminderText = ({ client, projectName, payment, money, day, t, now = new Date() }) => {
  const owed = owedAmounts(client).map((a) => money(a.due, a.currency)).join(" + ");
  const lines = [
    t("reminder.hello", { name: client.name }),
    t("reminder.owed", { project: projectName, amount: owed }),
  ];
  if (payment) lines.push(t("reminder.lastPayment", { amount: money(payment.amount, payment.currency), date: day(payment.date) }));
  const days = daysUntil(client.dueDate, now);
  if (days !== null) lines.push(t(days < 0 ? "reminder.wasDue" : "reminder.due", { date: day(client.dueDate) }));
  lines.push(t("reminder.thanks"));
  return lines.join("\n");
};

// WhatsApp with the message: to his number, or to a contact the user picks when there is none
export const reminderLink = (phone, text) => {
  const digits = String(phone ?? "").replace(/^00/, "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};
