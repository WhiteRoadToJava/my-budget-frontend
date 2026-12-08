// Clients, items and sale lines of a project: pure helpers for the forms, the project page
// and a client's statement.

export const UNITS = ["PIECE", "HOUR", "DAY", "TRIP", "KG", "TON", "LITER", "METER", "SQUARE_METER", "OTHER"];

const text = (value) => String(value ?? "").trim();
const number = (value) => (value === "" || value == null ? null : Number(value));
export const round2 = (value) => Math.round(value * 100) / 100;

// ---------- clients ----------

export const emptyClient = () => ({ id: "", name: "", phone: "", notes: "", dueDate: "" });

export const clientRowsOf = (project) =>
  (project?.clients ?? []).map((c) => ({
    id: c.id, name: c.name, phone: c.phone ?? "", notes: c.notes ?? "", dueDate: c.dueDate ? String(c.dueDate).slice(0, 10) : "",
  }));

// "" when the list can be saved, else an i18n key (the server checks the same)
export const validateClients = (rows = []) => {
  if (rows.length > 500) return "sales.validation.tooManyClients";
  for (const row of rows) {
    if (!text(row.name)) return "sales.validation.clientName";
    if (text(row.name).length > 100) return "sales.validation.nameTooLong";
    if (text(row.phone).length > 30) return "sales.validation.phoneTooLong";
  }
  return "";
};

export const toClientRequests = (rows = []) =>
  rows.map((r) => ({
    id: r.id || null, name: text(r.name), phone: text(r.phone) || null, notes: text(r.notes) || null,
    dueDate: r.dueDate || null,
  }));

// ---------- items ----------

export const emptyItem = (currency = "") => ({
  id: "", name: "", unit: "PIECE", unitLabel: "", currency, price: "", trackStock: false,
});

export const itemRowsOf = (project) =>
  (project?.items ?? []).map((i) => ({
    id: i.id, name: i.name, unit: i.unit ?? "PIECE", unitLabel: i.unitLabel ?? "", currency: i.currency ?? "",
    price: i.price == null ? "" : String(i.price), trackStock: Boolean(i.trackStock),
  }));

export const validateItems = (rows = []) => {
  if (rows.length > 200) return "sales.validation.tooManyItems";
  for (const row of rows) {
    if (!text(row.name)) return "sales.validation.itemName";
    if (text(row.name).length > 100) return "sales.validation.nameTooLong";
    if (row.unit === "OTHER" && !text(row.unitLabel)) return "sales.validation.unitLabel";
    if (!row.currency) return "sales.validation.currency";
    const price = number(row.price);
    if (price !== null && !(price >= 0)) return "sales.validation.price";
  }
  return "";
};

export const toItemRequests = (rows = []) =>
  rows.map((r) => ({
    id: r.id || null,
    name: text(r.name),
    unit: r.unit || "PIECE",
    unitLabel: r.unit === "OTHER" ? text(r.unitLabel) : null,
    currency: r.currency,
    price: number(r.price),
    trackStock: Boolean(r.trackStock),
  }));

// "hour", "can"...: the unit's word (t is i18n.t)
export const unitName = (item, t) =>
  item?.unit === "OTHER" ? item.unitLabel : t(`sales.units.${item?.unit ?? "PIECE"}`);

// ---------- a sale line ----------

// sale: an existing line to edit; project: for the first client and the default currency
export const emptySaleForm = (sale, today, defaults = {}) => ({
  clientId: sale?.clientId ?? defaults.clientId ?? "",
  itemId: sale?.itemId ?? "",
  description: sale?.description ?? "",
  quantity: sale ? String(sale.quantity) : "1",
  unitPrice: sale ? String(sale.unitPrice) : "",
  currency: sale?.currency ?? defaults.currency ?? "",
  date: sale?.date ?? today,
  note: sale?.note ?? "",
  paidNow: false,
  // the part paid now; empty = the whole amount
  paidAmount: "",
});

// choosing an item fills its price and currency (the user can still change them)
export const withItem = (form, item) => ({
  ...form,
  itemId: item?.id ?? "",
  unitPrice: item?.price != null ? String(item.price) : form.unitPrice,
  currency: item?.currency ?? form.currency,
});

export const saleAmount = (form) => {
  const quantity = Number(form.quantity);
  const price = Number(form.unitPrice);
  if (!(quantity > 0) || !(price >= 0) || form.unitPrice === "") return 0;
  return round2(quantity * price);
};

export const validateSaleForm = (form, today) => {
  if (!form.clientId) return "sales.validation.client";
  if (!form.itemId && !text(form.description)) return "sales.validation.description";
  if (text(form.description).length > 200) return "sales.validation.descriptionTooLong";
  if (!(Number(form.quantity) > 0)) return "sales.validation.quantity";
  if (form.unitPrice === "" || !(Number(form.unitPrice) >= 0)) return "sales.validation.price";
  if (!(saleAmount(form) > 0)) return "sales.validation.amount";
  if (!form.currency) return "sales.validation.currency";
  if (form.date && today && form.date > today) return "sales.validation.future";
  if (text(form.note).length > 500) return "sales.validation.noteTooLong";
  return "";
};

export const toSaleRequest = (form) => ({
  clientId: form.clientId,
  itemId: form.itemId || null,
  description: text(form.description) || null,
  quantity: Number(form.quantity),
  unitPrice: Number(form.unitPrice),
  currency: form.currency,
  date: form.date || null,
  note: text(form.note) || null,
});

// "Paid now": the income that pays the sale, into the chosen account, linked to the client
// paidAmount: the part paid now (empty = all of it)
export const paymentFor = (sale, { projectId, accountId, category, description, paidAmount }) => ({
  amount: number(paidAmount) ?? sale.amount,
  currency: sale.currency,
  account: { id: accountId },
  category,
  description,
  projectId,
  clientId: sale.clientId,
});

// what a sale line shows: the item and quantity, or the quick sale's description
export const saleTitle = (sale, items = [], t) => {
  const item = items.find((i) => i.id === sale.itemId);
  if (!item) return sale.description ?? "";
  const qty = `${round2(sale.quantity)} ${unitName(item, t)}`;
  return sale.description ? `${item.name} · ${qty} · ${sale.description}` : `${item.name} · ${qty}`;
};

// ---------- a payment from a client (the income forms) ----------

// what the income sends for its client; settled* only when the debt is in another currency
export const clientFields = ({ clientId, settledCurrency, settledAmount }, incomeCurrency) => {
  if (!clientId) return { clientId: null, settledAmount: null, settledCurrency: null };
  const other = settledCurrency && settledCurrency !== incomeCurrency;
  return {
    clientId,
    settledCurrency: other ? settledCurrency : null,
    settledAmount: other ? number(settledAmount) : null,
  };
};

// "" or an i18n key
export const validateClientPayment = ({ clientId, settledCurrency, settledAmount }, incomeCurrency) => {
  if (!clientId || !settledCurrency || settledCurrency === incomeCurrency) return "";
  return number(settledAmount) > 0 ? "" : "sales.validation.settled";
};

// ---------- numbers ----------

// a partner's part of the profit counting what the clients still owe (for information only)
export const expectedShares = (partner, salesTotals = []) =>
  salesTotals.map((s) => ({ currency: s.currency, amount: round2((s.salesProfit * (partner.share ?? 0)) / 100) }));

// One client's statement in a project, oldest first: his sale lines (he owes) and his payments
// (he paid; a cancelled payment and its reversal are left out). Each line: { key, date, kind,
// title, amount, currency }, kind "sale" | "payment". A payment shows the amount it settles.
export const clientStatementRows = ({ sales = [], transactions = [], projectId, clientId, items = [], t }) => {
  const lines = sales
    .filter((s) => s.clientId === clientId)
    .map((s) => ({ key: `s-${s.id}`, date: String(s.date), kind: "sale", title: saleTitle(s, items, t),
      amount: s.amount, currency: s.currency }));
  for (const row of transactions) {
    if (row.projectId !== projectId || row.clientId !== clientId || row.type !== "incomse") continue;
    if (row.cancelled || row.reversal) continue;
    lines.push({
      key: `p-${row.id}`, date: String(row.createdAt ?? "").slice(0, 10), kind: "payment",
      title: row.description ?? "",
      amount: row.settledAmount ?? row.amount, currency: row.settledCurrency ?? row.currency,
    });
  }
  return lines.sort((a, b) => a.date.localeCompare(b.date));
};

// the client's statement as text for WhatsApp (money(amount, currency), day(date), t = i18n.t)
export const clientStatementText = ({ projectName, client, rows, money, day, t }) => {
  const lines = [`${t("sales.statementTitle")}: ${client.name}`, `${t("partners.project")}: ${projectName}`];
  for (const a of client.amounts ?? []) {
    lines.push("", `— ${a.currency} —`,
      `${t("sales.sold")}: ${money(a.sold, a.currency)}`,
      `${t("sales.paid")}: ${money(a.paid, a.currency)}`,
      `${t(a.due < 0 ? "sales.paidAhead" : "sales.due")}: ${money(Math.abs(a.due), a.currency)}`);
  }
  if (rows.length > 0) {
    lines.push("", `${t("sales.lines")}:`);
    for (const row of rows) {
      const note = row.title ? ` · ${row.title}` : "";
      lines.push(`${day(row.date)}  ${t(`sales.kinds.${row.kind}`)}  ${money(row.amount, row.currency)}${note}`);
    }
  }
  return lines.join("\n");
};

// ---------- stock bought by an expense (the expense forms) ----------

// what the expense sends for its item; costAmount only when the item is in another currency
export const purchaseFields = ({ itemId, quantity, costAmount }, itemCurrency, expenseCurrency) => {
  if (!itemId) return { itemId: null, quantity: null, costAmount: null };
  const other = itemCurrency && itemCurrency !== expenseCurrency;
  return { itemId, quantity: number(quantity), costAmount: other ? number(costAmount) : null };
};

// "" or an i18n key
export const validatePurchase = ({ itemId, quantity, costAmount }, itemCurrency, expenseCurrency) => {
  if (!itemId) return "";
  if (!(number(quantity) > 0)) return "sales.validation.boughtQuantity";
  if (itemCurrency && itemCurrency !== expenseCurrency && !(number(costAmount) > 0)) return "sales.validation.cost";
  return "";
};

// the project has something to show about stock: an item kept in stock, or units bought
export const hasStock = (project) =>
  (project?.stock ?? []).some((s) => s.trackStock || s.bought > 0);

// "" or an i18n key: the part paid now is above zero and at most the sale's amount
export const validatePaidNow = (form) => {
  if (!form.paidNow || form.paidAmount === "" || form.paidAmount == null) return "";
  const paid = Number(form.paidAmount);
  if (!(paid > 0)) return "sales.validation.paidAmount";
  if (paid > saleAmount(form)) return "sales.validation.paidTooMuch";
  return "";
};

// ---------- what is paid of each sale line ----------

// A client's payments go to his sale lines oldest first, per currency (his account is one
// running account; this only shows which lines are paid). Each sale id →
// { paid, left, status: "paid" | "partial" | "unpaid" }. Cancelled payments and reversals count for nothing.
export const saleStatuses = (sales = [], transactions = [], projectId) => {
  const pool = new Map(); // client|currency → money not yet given to a line
  for (const row of transactions) {
    if (row.projectId !== projectId || !row.clientId || row.type !== "incomse") continue;
    if (row.cancelled || row.reversal) continue;
    const key = `${row.clientId}|${row.settledCurrency ?? row.currency}`;
    pool.set(key, (pool.get(key) ?? 0) + Number(row.settledAmount ?? row.amount ?? 0));
  }
  const oldestFirst = [...sales].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id)));
  const result = {};
  for (const sale of oldestFirst) {
    const key = `${sale.clientId}|${sale.currency}`;
    const available = pool.get(key) ?? 0;
    const paid = round2(Math.min(available, sale.amount));
    pool.set(key, round2(available - paid));
    const left = round2(sale.amount - paid);
    result[sale.id] = { paid, left, status: left <= 0 ? "paid" : paid > 0 ? "partial" : "unpaid" };
  }
  return result;
};
