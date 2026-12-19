// The text of a notification, written here from its type and params in the user's language
// (the server keeps no text). t = i18n.t, language = i18n.language.

// "2026-12-10" -> "10 December" in the user's language (read as a local day, not UTC)
export const dayLabel = (iso, language) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(language, { day: "numeric", month: "long" });
};

// "income 500 USD", "expense 20 SEK" ... (empty when the schedule has no amount)
const money = (p, t) => {
  const kind = {
    INCOMSE: t("notifications.kind.income"),
    EXPENSE: t("notifications.kind.expense"),
    TRANSFER: t("notifications.kind.transfer"),
    DEBT_PAYMENT: t("notifications.kind.debtPayment"),
  }[p.kind] ?? "";
  const amount = p.amount ? `${p.amount} ${p.currency ?? ""}`.trim() : "";
  return [kind, amount].filter(Boolean).join(" ");
};

const TEXTS = {
  SCHEDULE_DONE: (p, t) => t("notifications.text.scheduleDone", { name: p.name, money: money(p, t) }),
  SCHEDULE_TOMORROW: (p, t) => t("notifications.text.scheduleTomorrow", { name: p.name, money: money(p, t) }),
  SCHEDULE_FAILED: (p, t) => t("notifications.text.scheduleFailed", { name: p.name }),
  SCHEDULE_SKIPPED: (p, t) => t("notifications.text.scheduleSkipped", { name: p.name }),
  SCHEDULE_STOPPED: (p, t) => t("notifications.text.scheduleStopped", { name: p.name }),
  DEBT_FINISHED: (p, t) => t("notifications.text.debtFinished", { name: p.name }),
  SUBSCRIPTION_ENDING: (p, t, language) =>
    t("notifications.text.subscriptionEnding", { count: Number(p.days) || 0, date: dayLabel(p.endsAt, language) }),
  SUBSCRIPTION_ENDED: (p, t, language) =>
    t("notifications.text.subscriptionEnded", { date: dayLabel(p.endsAt, language) }),
  PASSWORD_CHANGED: (p, t) => t("notifications.text.passwordChanged"),
  ACCOUNT_LOCKED: (p, t) => t("notifications.text.accountLocked", { minutes: p.minutes ?? "" }),
  CLIENT_PAYMENT_DUE: (p, t) =>
    t("notifications.text.clientPaymentDue", { name: p.name, project: p.project, money: money(p, t) }),
  CLIENT_PAYMENT_LATE: (p, t) =>
    t("notifications.text.clientPaymentLate", { name: p.name, project: p.project, money: money(p, t) }),
  WORKER_MESSAGE: (p, t) => t("notifications.text.workerMessage", { name: p.name, project: p.project }),
  WORKER_OBJECTION: (p, t) => t("notifications.text.workerObjection", { name: p.name, project: p.project }),
  PROJECT_REPLY: (p, t) => t("notifications.text.projectReply", { project: p.project }),
  OBJECTION_RESOLVED: (p, t) => t("notifications.text.objectionResolved", { project: p.project }),
};

export const notificationText = (notification, t, language) => {
  const write = TEXTS[notification?.type];
  return write ? write(notification.params ?? {}, t, language) : t("notifications.text.unknown");
};

// the colour of the dot: good news, a heads-up, or something to look at
export const notificationTone = (type) => {
  if (type === "SCHEDULE_DONE" || type === "DEBT_FINISHED") return "good";
  if (type === "SCHEDULE_TOMORROW" || type === "SUBSCRIPTION_ENDING" || type === "PASSWORD_CHANGED"
    || type === "CLIENT_PAYMENT_DUE" || type === "WORKER_MESSAGE" || type === "PROJECT_REPLY") return "info";
  if (type === "OBJECTION_RESOLVED") return "good";
   return "info";
};

// today: "14:05"; yesterday: "Yesterday"; before: "3 Dec"
export const whenLabel = (createdAt, t, language, now = new Date()) => {
  if (!createdAt) return "";
  const at = new Date(createdAt);
  if (Number.isNaN(at.getTime())) return "";
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  if (at >= startOfToday) return at.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });
  if (at >= startOfYesterday) return t("notifications.yesterday");
  return at.toLocaleDateString(language, { day: "numeric", month: "short" });
};

// the badge: 1..9, then "9+"
export const badgeLabel = (count) => (count > 9 ? "9+" : String(count));

// how often the bell asks for the unread count
export const UNREAD_POLL_MS = 60 * 1000;