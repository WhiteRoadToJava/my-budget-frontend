// The quick start card on the overview: a few first steps for a new user, ticked by
// themselves from the user's data, and gone once all are done or the user hides it.

export const QUICK_STEPS = [
  { id: "account", link: "/user/accounts" },
  { id: "baseCurrency", link: "/user/settings" },
  { id: "firstTransaction", link: "/user/transactions" },
  { id: "install", link: "/user/guide#offline" },
  { id: "guide", link: "/user/guide" },
];

export const GUIDE_SEEN_KEY = "guideSeen";
export const hiddenKey = (username) => `quickStartHidden:${String(username ?? "").toLowerCase()}`;

// the steps with done true/false
// accounts: the user's accounts; transactions: his rows (a reversal is not a transaction he typed)
export const quickStartSteps = ({ accounts = [], transactions = [], baseCurrency = null,
  installed = false, guideSeen = false }) => {
  const done = {
    account: accounts.length > 0,
    baseCurrency: Boolean(baseCurrency),
    firstTransaction: transactions.some((t) => !t.reversal),
    install: Boolean(installed),
    guide: Boolean(guideSeen),
  };
  return QUICK_STEPS.map((step) => ({ ...step, done: done[step.id] }));
};

export const doneCount = (steps) => steps.filter((s) => s.done).length;

// shown while a step is left and the user has not hidden it
export const showQuickStart = (steps, hidden) => !hidden && doneCount(steps) < steps.length;

// localStorage, quietly: private mode or a full storage only means the card forgets
export const readFlag = (key, storage = globalThis.localStorage) => {
  try {
    return storage?.getItem(key) === "1";
  } catch {
    return false;
  }
};

export const setFlag = (key, storage = globalThis.localStorage) => {
  try {
    storage?.setItem(key, "1");
  } catch {
    // nothing to do
  }
};
