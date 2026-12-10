// Settlements between the partners of a project: one partner paid another.
// For their numbers the payer's "received" goes down and the receiver's goes up (the server
// counts it); nothing changes in the project's money or profit.

const CENT = 0.005;
const round = (value) => Math.round(value * 100) / 100;

export const emptySettlementForm = (today, start = {}) => ({
  fromPartnerId: start.fromPartnerId ?? "",
  toPartnerId: start.toPartnerId ?? "",
  amount: start.amount != null ? String(start.amount) : "",
  currency: start.currency ?? "",
  date: today,
  note: "",
  withTransfer: false,
});

// "" when the form can be saved, else an i18n key (the server checks the same)
export const validateSettlementForm = (form, today) => {
  if (!form.fromPartnerId || !form.toPartnerId) return "settlements.validation.partners";
  if (form.fromPartnerId === form.toPartnerId) return "settlements.validation.samePartner";
  const amount = Number(form.amount);
  if (!(amount > 0) || round(amount) <= 0) return "settlements.validation.amount";
  if (!form.currency) return "settlements.validation.currency";
  if (form.date && today && form.date > today) return "settlements.validation.future";
  if (String(form.note ?? "").length > 500) return "settlements.validation.note";
  return "";
};

export const toSettlementRequest = (form) => ({
  fromPartnerId: form.fromPartnerId,
  toPartnerId: form.toPartnerId,
  amount: round(Number(form.amount)),
  currency: form.currency,
  date: form.date || null,
  note: String(form.note ?? "").trim() || null,
});

// Who pays whom, per currency, so every partner's "still due" becomes zero, with as few
// payments as possible: who got more than his part (due below zero) pays who is still owed.
// [{ currency, fromPartnerId, toPartnerId, amount }]
export const suggestSettlements = (partners = []) => {
  const currencies = [...new Set(partners.flatMap((p) => (p.amounts ?? []).map((a) => a.currency)))];
  const result = [];
  for (const currency of currencies) {
    const dueOf = (p) => (p.amounts ?? []).find((a) => a.currency === currency)?.due ?? 0;
    const payers = partners.map((p) => ({ id: p.id, left: -dueOf(p) })).filter((x) => x.left > CENT)
      .sort((a, b) => b.left - a.left);
    const owed = partners.map((p) => ({ id: p.id, left: dueOf(p) })).filter((x) => x.left > CENT)
      .sort((a, b) => b.left - a.left);
    let i = 0;
    let j = 0;
    while (i < payers.length && j < owed.length) {
      const amount = round(Math.min(payers[i].left, owed[j].left));
      if (amount > 0) result.push({ currency, fromPartnerId: payers[i].id, toPartnerId: owed[j].id, amount });
      payers[i].left -= amount;
      owed[j].left -= amount;
      if (payers[i].left <= CENT) i++;
      if (owed[j].left <= CENT) j++;
    }
  }
  return result;
};

// What belongs to no partner, per currency: the partners' "still due" added up, when it is
// not zero (e.g. a cost paid from an account no partner is linked to). [{ currency, amount }]
export const unassignedByCurrency = (partners = []) => {
  const sums = new Map();
  for (const p of partners) {
    for (const a of p.amounts ?? []) sums.set(a.currency, (sums.get(a.currency) ?? 0) + a.due);
  }
  return [...sums].map(([currency, amount]) => ({ currency, amount: round(amount) }))
    .filter((x) => Math.abs(x.amount) > CENT);
};

// every partner of a project with partners has nothing left due, in every currency
export const isSettled = (partners = []) =>
  partners.length > 0 &&
  partners.some((p) => (p.amounts ?? []).length > 0) &&
  partners.every((p) => (p.amounts ?? []).every((a) => Math.abs(a.due) <= CENT));

// A partner's settlements as statement rows (merged with his transactions):
// kind "settlementPaid" (he paid another partner) or "settlementReceived".
export const settlementRows = (settlements = [], partnerId, nameOf = () => "") =>
  settlements
    .filter((s) => s.fromPartnerId === partnerId || s.toPartnerId === partnerId)
    .map((s) => {
      const paid = s.fromPartnerId === partnerId;
      const other = nameOf(paid ? s.toPartnerId : s.fromPartnerId);
      return {
        id: s.id,
        type: "settlement",
        kind: paid ? "settlementPaid" : "settlementReceived",
        createdAt: `${s.date}T12:00:00`,
        amount: s.amount,
        currency: s.currency,
        description: [other, s.note].filter(Boolean).join(" · "),
      };
    });

// The transfer for the same money between the user's accounts (the partners' linked
// accounts when they have them), to open in the transfer form.
export const transferDraftFor = (settlement, partners = [], description = "") => {
  const accountOf = (id) => partners.find((p) => p.id === id)?.accountId ?? "";
  return {
    sourceAccount: { id: accountOf(settlement.fromPartnerId) },
    destinationAccount: { id: accountOf(settlement.toPartnerId) },
    sourceCurrency: settlement.currency,
    destinationCurrency: settlement.currency,
    amountSent: settlement.amount,
    exChangeRate: 1,
    amountReceived: settlement.amount,
    description,
  };
};
