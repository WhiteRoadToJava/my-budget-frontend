// The schedule form (new and edit, income, expense, transfer and debt payment): its fields,
// the checks before sending, and the request bodies. Pure functions.
import { format } from "date-fns";

export const INTERVALS = [
  { value: "DAILY", label: "scheduleForm.intervals.DAILY" },
  { value: "WEEKLY", label: "scheduleForm.intervals.WEEKLY" },
  { value: "MONTHLY", label: "scheduleForm.intervals.MONTHLY" },
  { value: "YEARLY", label: "scheduleForm.intervals.YEARLY" },
];

export const intervalKey = (value) => INTERVALS.find((i) => i.value === value)?.label;

export const todayDay = (today = new Date()) => format(today, "yyyy-MM-dd");

// "2026-12-10T00:00:00" (or with .000Z) -> "2026-12-10": only the day, never moved by the time zone
export const dayOf = (value) => (value ? String(value).slice(0, 10) : "");

// what the backend reads as that day at 00:00
export const dayToRequest = (day) => `${day}T00:00:00.000Z`;

// a new schedule of this type
export const emptyScheduleForm = (type, today = new Date()) => ({
  type,
  name: "",
  description: "",
  category: "",
  sourceAccountId: "",
  sourceCurrency: "",
  destinationAccountId: "",
  destinationCurrency: "",
  amount: "",
  rate: "",
  interval: "MONTHLY",
  day: todayDay(today),
});

// an existing schedule in the form (a category saved as text is not a category: empty)
export const scheduleToForm = (schedule, isCategoryKey = () => true) => ({
  type: schedule.transactionType,
  name: schedule.name ?? "",
  description: schedule.description ?? "",
  category: schedule.category && isCategoryKey(schedule.category) ? schedule.category : "",
  sourceAccountId: schedule.sourceAccount?.id ?? "",
  sourceCurrency: schedule.sourceCurrency ?? "",
  destinationAccountId: schedule.destinationAccount?.id ?? "",
  destinationCurrency: schedule.destinationCurrency ?? "",
  amount: schedule.amountSend == null ? "" : String(schedule.amountSend),
  rate: schedule.exChangeRate == null ? "" : String(schedule.exChangeRate),
  interval: schedule.scheduleInterval ?? "MONTHLY",
  day: dayOf(schedule.executionDate),
});

const positive = (value) => {
  const n = Number(value);
  return value !== "" && value != null && Number.isFinite(n) && n > 0;
};

// the received amount of a transfer: amount × rate (rate 1 in one currency)
export const receivedOf = (form) => {
  const rate = form.sourceCurrency === form.destinationCurrency ? 1 : Number(form.rate);
  const received = Number(form.amount) * rate;
  return Number.isFinite(received) ? Math.round(received * 100) / 100 : 0;
};

// the translation key of the first problem, or null. isNew: a new schedule can not start
// in the past (it would run at once); an edit may keep its date.
export const validateScheduleForm = (form, { isNew = true, today = new Date() } = {}) => {
  if (!form.name.trim()) return "messages.nameRequired";
  if (!form.sourceAccountId) return "scheduleForm.accountRequired";
  if (!positive(form.amount)) return "messages.amountless";
  if (!form.interval) return "scheduleForm.intervalRequired";
  if (!form.day) return "messages.dateRequired";
  if (isNew && form.day < todayDay(today)) return "scheduleForm.noPastDate";
  if ((form.type === "INCOMSE" || form.type === "EXPENSE") && !form.category) return "messages.categoryRequired";
  if (form.type === "TRANSFER") {
    if (!form.destinationAccountId) return "scheduleForm.destinationRequired";
    const sameCurrency = form.sourceCurrency === form.destinationCurrency;
    if (form.sourceAccountId === form.destinationAccountId && sameCurrency) return "currencies.samePocket";
    if (!sameCurrency && !positive(form.rate)) return "currencies.rateRequired";
  }
  return null;
};

const transferFields = (form) => {
  if (form.type !== "TRANSFER") return {};
  const sameCurrency = form.sourceCurrency === form.destinationCurrency;
  return {
    destinationAccountId: form.destinationAccountId,
    destinationCurrency: form.destinationCurrency,
    exChangeRate: sameCurrency ? 1 : Number(form.rate),
    amountReceived: receivedOf(form),
  };
};

// POST /user/schedules/excute
export const formToCreateRequest = (form) => ({
  name: form.name.trim(),
  description: form.description.trim(),
  category: form.type === "TRANSFER" ? "transfer" : form.category,
  transactionTypes: [form.type],
  scheduleIntervals: [form.interval],
  sourceAccountId: form.sourceAccountId,
  sourceCurrency: form.sourceCurrency,
  amountSend: Number(form.amount),
  nextExecutionDate: dayToRequest(form.day),
  isActive: true,
  ...transferFields(form),
});

// PATCH /user/schedules/{id}/update-schedule (the type and the debt stay)
export const formToUpdateRequest = (form) => ({
  name: form.name.trim(),
  description: form.description.trim(),
  ...(form.type === "INCOMSE" || form.type === "EXPENSE" ? { category: form.category } : {}),
  scheduleIntervalSet: [form.interval],
  sourceAccountId: form.sourceAccountId,
  // a debt payment is in the debt's currency: the server decides it
  ...(form.type === "DEBT_PAYMENT" ? {} : { sourceCurrency: form.sourceCurrency }),
  amountSend: Number(form.amount),
  nextExecutionDate: dayToRequest(form.day),
  ...transferFields(form),
});
