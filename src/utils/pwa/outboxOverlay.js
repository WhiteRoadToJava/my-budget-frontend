// While a row waits in the outbox, the lists and balances already show it ("approximate"):
// a waiting transaction row, and the account's balance with its amount. The next load
// from the server (after sending) replaces all of it with the real data.

const round2 = (n) => Math.round(Number(n) * 100) / 100;

const listOf = (accountsData) =>
  Array.isArray(accountsData) ? accountsData : accountsData?.accounts ?? [];

const withList = (accountsData, list) =>
  Array.isArray(accountsData) ? list : { ...accountsData, accounts: list };

const findAccount = (accountsData, id) => listOf(accountsData).find((a) => a.id === id) ?? { id };

// the account's pocket in `currency` moved by `delta`
const move = (account, currency, delta) => {
  if (Array.isArray(account.balances) && account.balances.length > 0) {
    return {
      ...account,
      balances: account.balances.map((p) =>
        p.currency === currency ? { ...p, totalBalance: round2(Number(p.totalBalance ?? 0) + delta) } : p),
    };
  }
  if (account.currency === currency) {
    return { ...account, totalBalance: round2(Number(account.totalBalance ?? account.balance ?? 0) + delta) };
  }
  return account;
};

// the changes a waiting row makes: [{ accountId, currency, delta }]
export const balanceChangesOf = (item) => {
  const d = item.data ?? {};
  if (item.kind === "income") return [{ accountId: d.account?.id, currency: d.currency, delta: Number(d.amount) }];
  if (item.kind === "expense") return [{ accountId: d.account?.id, currency: d.currency, delta: -Number(d.amount) }];
  if (item.kind === "transfer") {
    return [
      { accountId: d.sourceAccount?.id, currency: d.sourceCurrency, delta: -Number(d.amountSent) },
      { accountId: d.destinationAccount?.id, currency: d.destinationCurrency, delta: Number(d.amountReceived) },
    ];
  }
  return [];
};

export const accountsWith = (accountsData, item) => {
  if (!accountsData) return accountsData;
  const changes = balanceChangesOf(item).filter((c) => c.accountId && c.currency && Number.isFinite(c.delta));
  const list = listOf(accountsData).map((a) =>
    changes.filter((c) => c.accountId === a.id).reduce((acc, c) => move(acc, c.currency, c.delta), a));
  return withList(accountsData, list);
};

// the rows a waiting item adds to the transaction list
export const pendingRowsOf = (item, accountsData) => {
  const d = item.data ?? {};
  const base = {
    pending: true, createdAt: d.createdAt, description: d.description, category: d.category,
    projectId: d.projectId,
  };
  if (item.kind === "income" || item.kind === "expense") {
    return [{
      ...base, id: `pending-${item.key}`, type: item.kind === "income" ? "incomse" : "expense",
      amount: Number(d.amount), currency: d.currency, sourceAccount: findAccount(accountsData, d.account?.id),
    }];
  }
  if (item.kind === "transfer") {
    const source = findAccount(accountsData, d.sourceAccount?.id);
    const destination = findAccount(accountsData, d.destinationAccount?.id);
    return [
      { ...base, id: `pending-${item.key}-out`, type: "out-transfer", amount: Number(d.amountSent),
        currency: d.sourceCurrency, sourceAccount: source, destinationAccount: destination },
      { ...base, id: `pending-${item.key}-in`, type: "in-transfer", amount: Number(d.amountReceived),
        currency: d.destinationCurrency, sourceAccount: destination, destinationAccount: source },
    ];
  }
  return [];
};

// show a waiting item in the react-query cache (the transaction list and the balances)
export const showPending = (queryClient, item) => {
  if (!queryClient) return;
  const accountsData = queryClient.getQueryData(["accounts"]);
  const rows = pendingRowsOf(item, accountsData);
  if (rows.length > 0) {
    queryClient.setQueryData(["transactions"], (list) => (Array.isArray(list) ? [...rows, ...list] : list));
  }
  queryClient.setQueryData(["accounts"], (data) => accountsWith(data, item));
};
