// One user's limits on the admin's user page. An empty field means "the default for everyone".

// the same names and order as Quotas.DEFAULTS in the backend
export const LIMIT_KEYS = ["accounts", "categories", "schedules", "debts", "projects", "writesPerDay"];

// the highest value an admin can give (Quotas.MAX_LIMIT)
export const MAX_LIMIT = 100000;

// the user's own values as text fields ("" = default)
export const limitsToForm = (own = {}) =>
  Object.fromEntries(LIMIT_KEYS.map((k) => [k, own?.[k] == null ? "" : String(own[k])]));

// a field: "" -> null (default), a whole number 0..MAX_LIMIT -> the number, anything else -> undefined (wrong)
export const parseLimit = (text) => {
  const value = String(text ?? "").trim();
  if (value === "") return null;
  if (!/^\d+$/.test(value)) return undefined;
  const n = Number(value);
  return n <= MAX_LIMIT ? n : undefined;
};

// { request, errors }: the body for the server, and the fields that are wrong
export const formToRequest = (form) => {
  const request = {};
  const errors = [];
  for (const k of LIMIT_KEYS) {
    const n = parseLimit(form[k]);
    if (n === undefined) errors.push(k);
    else request[k] = n;
  }
  return { request, errors };
};