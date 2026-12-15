// Workers of a project (phase 5A): the form rows, the expense fields of a payment,
// the calendar of a month and the statement text. Pure functions, tested in workers.test.js.

export const PAY_TYPES = ["MONTHLY", "DAILY", "FIXED"];
export const STATUSES = ["PRESENT", "ABSENT", "LEAVE"];
export const DEFAULT_WORK_DAYS = 26;

const number = (value) => (value === "" || value == null ? null : Number(value));
const round2 = (value) => Math.round(value * 100) / 100;

export const emptyJob = () => ({ id: "", description: "", amount: "", doneDate: "" });

export const emptyWorker = (currency = "") => ({
  id: "", name: "", phone: "", payType: "DAILY", currency, rate: "",
  workDaysPerMonth: String(DEFAULT_WORK_DAYS), startDate: "", endDate: "", notes: "", jobs: [],
});

// the saved workers as form rows (strings for the inputs)
export const workerRowsOf = (project) =>
  (project?.workers ?? []).map((w) => ({
    id: w.id, name: w.name ?? "", phone: w.phone ?? "", payType: w.payType, currency: w.currency ?? "",
    rate: w.rate == null ? "" : String(w.rate),
    workDaysPerMonth: String(w.workDaysPerMonth ?? DEFAULT_WORK_DAYS),
    startDate: w.startDate ?? "", endDate: w.endDate ?? "", notes: w.notes ?? "",
    jobs: (w.jobs ?? []).map((j) => ({ id: j.id, description: j.description, amount: String(j.amount), doneDate: j.doneDate ?? "" })),
  }));

// "" or an i18n key for the first problem
export const validateWorkers = (rows) => {
  for (const w of rows) {
    if (!w.name.trim()) return "workers.validation.name";
    if (!w.currency) return "workers.validation.currency";
    if (w.payType !== "FIXED" && !(number(w.rate) > 0)) return "workers.validation.rate";
    if (w.payType === "MONTHLY") {
      if (!w.startDate) return "workers.validation.start";
      const days = number(w.workDaysPerMonth);
      if (!(days >= 1 && days <= 31)) return "workers.validation.workDays";
    }
    if (w.startDate && w.endDate && w.endDate < w.startDate) return "workers.validation.end";
    if (w.payType === "FIXED") {
      for (const j of w.jobs) {
        if (!j.description.trim()) return "workers.validation.job";
        if (!(number(j.amount) > 0)) return "workers.validation.jobAmount";
      }
    }
  }
  return "";
};

export const toWorkerRequests = (rows) =>
  rows.map((w) => ({
    id: w.id || null,
    name: w.name.trim(),
    phone: w.phone.trim() || null,
    payType: w.payType,
    currency: w.currency,
    rate: w.payType === "FIXED" ? null : number(w.rate),
    workDaysPerMonth: w.payType === "MONTHLY" ? number(w.workDaysPerMonth) : null,
    startDate: w.startDate || null,
    endDate: w.endDate || null,
    notes: w.notes.trim() || null,
    jobs: w.payType === "FIXED"
      ? w.jobs.map((j) => ({ id: j.id || null, description: j.description.trim(), amount: number(j.amount), doneDate: j.doneDate || null }))
      : [],
  }));

// the expense fields of a payment to a worker: in his currency the amount settles itself,
// in another currency the user gives how much of his wage it settles
export const workerPayFields = ({ workerId, settledAmount }, workerCurrency, expenseCurrency) => {
  if (!workerId) return { workerId: null, settledAmount: null };
  const other = workerCurrency && workerCurrency !== expenseCurrency;
  return { workerId, settledAmount: other ? number(settledAmount) : null };
};

export const validateWorkerPay = ({ workerId, settledAmount }, workerCurrency, expenseCurrency) => {
  if (!workerId) return "";
  if (workerCurrency && workerCurrency !== expenseCurrency && !(number(settledAmount) > 0)) {
    return "workers.validation.settled";
  }
  return "";
};

// owed to him / settled / advance (he got more than he earned)
export const balanceState = (balance) => (balance > 0.004 ? "owed" : balance < -0.004 ? "advance" : "settled");

// the balance of each worker of the project, by id
export const balancesById = (project) =>
  Object.fromEntries((project?.workerBalances ?? []).map((b) => [b.workerId, b]));

// wages owed to the workers, per currency (shown next to the profit, not taken from it)
export const owedWages = (project) => {
  const owed = {};
  (project?.workerBalances ?? []).forEach((b) => {
    if (b.balance > 0) owed[b.currency] = round2((owed[b.currency] ?? 0) + b.balance);
  });
  return Object.entries(owed).map(([currency, amount]) => ({ currency, amount }));
};

const pad = (n) => String(n).padStart(2, "0");
export const monthKey = (year, month) => `${year}-${pad(month)}`;

export const shiftMonth = (key, delta) => {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return monthKey(d.getUTCFullYear(), d.getUTCMonth() + 1);
};

// The weeks of a month for the calendar: arrays of 7 cells, null outside the month.
// weekStartsOn: 0 Sunday, 1 Monday, 6 Saturday (the user's first day of the week).
export const monthGrid = (key, weekStartsOn = 1) => {
  const [y, m] = key.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const firstDay = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const lead = (firstDay - weekStartsOn + 7) % 7;
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${key}-${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
};

// The statement as a WhatsApp text: what he earned (months, days or jobs), what he got, the balance.
export const workerStatementText = ({ worker, balance, project, money, t }) => {
  const lines = [t("workers.statementTitle", { name: worker.name, project: project.name })];
  if (worker.payType === "MONTHLY") {
    (balance?.months ?? []).slice().reverse().forEach((m) => {
      const deducted = m.deductedDays?.length
        ? ` (${t("workers.deducted", { count: m.deductedDays.length, days: m.deductedDays.map((d) => Number(d.slice(8))).join(", ") })})`
        : "";
      lines.push(`${m.month}: ${money(m.wage, worker.currency)}${deducted}`);
    });
    if (balance?.monthSoFar != null) lines.push(`${t("workers.monthSoFar")}: ${money(balance.monthSoFar, worker.currency)}`);
  } else if (worker.payType === "DAILY") {
    lines.push(t("workers.paidDaysLine", { count: balance?.paidDays ?? 0, rate: money(worker.rate, worker.currency) }));
  } else {
    (worker.jobs ?? []).forEach((j) =>
      lines.push(`${j.description}: ${money(j.amount, worker.currency)} · ${j.doneDate ? t("workers.jobDone") : t("workers.jobNotDone")}`));
  }
  lines.push(`${t("workers.due")}: ${money(balance?.due ?? 0, worker.currency)}`);
  lines.push(`${t("workers.paid")}: ${money(balance?.paid ?? 0, worker.currency)}`);
  const state = balanceState(balance?.balance ?? 0);
  lines.push(`${t(`workers.state.${state}`)}: ${money(Math.abs(balance?.balance ?? 0), worker.currency)}`);
  return lines.join("\n");
};