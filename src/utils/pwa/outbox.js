// Saving without internet (PWA, phase 3): a new income, expense, transfer or project sale
// made offline (or whose sending broke) waits in a queue on the device ("outbox"), and is
// sent in order when the internet is back. Each one carries its own Idempotency-Key: if the
// line breaks after the server saved it, sending it again does not save it twice.
import { format } from "date-fns";
import { get, set } from "idb-keyval";

export const OUTBOX_KEY = "mybudget-outbox";

// what can wait in the queue (POST only)
const KINDS = [
  { kind: "income", test: (url) => /\/user\/incomse\/add-incomse$/.test(url) },
  { kind: "expense", test: (url) => /\/user\/expense\/add-expense$/.test(url) },
  { kind: "transfer", test: (url) => /\/user\/transfer\/execute$/.test(url) },
  { kind: "sale", test: (url) => /\/user\/projects\/[^/]+\/sales$/.test(url) },
];

export const queueKindOf = (method, url = "") =>
  String(method).toLowerCase() === "post" ? KINDS.find((k) => k.test(url))?.kind ?? null : null;

export const newKey = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
};

// no answer from the server at all (no internet, server down, timeout)
export const isNetworkFailure = (error) => !error?.response && error?.code !== "ERR_CANCELED";

const round2 = (n) => Math.round(Number(n) * 100) / 100;

// the time it was made: a row sent tomorrow keeps today's date and time
export const withRecordedTime = (kind, data, now = new Date()) => {
  if (kind === "sale") return data.date ? data : { ...data, date: format(now, "yyyy-MM-dd") };
  return data.createdAt ? data : { ...data, createdAt: format(now, "yyyy-MM-dd'T'HH:mm:ss") };
};

// the answer the form gets while the row waits: what it sent, marked as waiting
export const echoOf = (kind, data, key) => ({
  ...data,
  id: `pending-${key}`,
  queued: true,
  ...(kind === "sale" ? { amount: round2(Number(data.quantity) * Number(data.unitPrice)) } : {}),
});

export const makeItem = ({ kind, url, data, key, user, now = new Date() }) => ({
  key, kind, url, data, user, createdAt: now.toISOString(), status: "pending", error: null,
});

// after one send: "done" (saved), "stop" (try the rest later: no internet, signed out,
// subscription, too fast, server trouble) or "failed" (refused: the user must look at it)
export const afterSend = (status) => {
  if (status === undefined || status === null) return "stop";
  if (status >= 200 && status < 300) return "done";
  if ([401, 402, 403, 408, 409, 425, 429].includes(status) || status >= 500) return "stop";
  return "failed";
};

// a row's amount and currency for the list of waiting rows
export const itemSummary = (item) => {
  const d = item.data ?? {};
  if (item.kind === "transfer") return { amount: d.amountSent, currency: d.sourceCurrency };
  if (item.kind === "sale") return { amount: round2(Number(d.quantity) * Number(d.unitPrice)), currency: d.currency };
  return { amount: d.amount, currency: d.currency };
};

// ---------- the queue on the device ----------

let snapshot = [];
let loaded = false;
const listeners = new Set();
const tell = () => listeners.forEach((l) => l());

const save = async (items) => {
  snapshot = items;
  tell();
  try {
    await set(OUTBOX_KEY, items);
  } catch {
    // no IndexedDB (private window): the queue lives until the page closes
  }
};

export const loadOutbox = async () => {
  if (loaded) return snapshot;
  try {
    snapshot = (await get(OUTBOX_KEY)) ?? [];
  } catch {
    snapshot = [];
  }
  loaded = true;
  tell();
  return snapshot;
};

export const subscribeOutbox = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const outboxSnapshot = () => snapshot;

export const addToOutbox = async (item) => save([...(await loadOutbox()), item]);

export const removeFromOutbox = async (key) => save((await loadOutbox()).filter((i) => i.key !== key));

export const updateOutboxItem = async (key, patch) =>
  save((await loadOutbox()).map((i) => (i.key === key ? { ...i, ...patch } : i)));

// keep only the rows of `user` (another user signed in), or remove `user`'s (logout)
export const keepOnlyUser = async (user) => save((await loadOutbox()).filter((i) => i.user === user));
export const removeUser = async (user) => save((await loadOutbox()).filter((i) => i.user !== user));

export const itemsOf = (items, user) => items.filter((i) => i.user === user);
