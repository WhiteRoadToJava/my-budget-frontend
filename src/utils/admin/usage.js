// The same limits as Quotas in the backend: a count close to its limit is marked.
export const USAGE_LIMITS = {
  accounts: 50,
  categories: 100,
  schedules: 100,
  debts: 200,
};

export const USAGE_COLUMNS = ["accounts", "categories", "schedules", "debts", "transactions", "total"];

// 80% of the limit or more; columns without a limit are never marked.
// max: the user's own limit (an admin can change it), otherwise the default
export const isNearLimit = (column, value, max = USAGE_LIMITS[column]) => {
  return Boolean(max) && Number(value) >= max * 0.8;
};