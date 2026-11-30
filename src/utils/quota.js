import i18n from "../configuration/i18n";

// The backend answers 409 {code:"QUOTA_EXCEEDED", what, max} when the user already has
// as many accounts, categories, schedules or debts as allowed.
export const QUOTA_KEYS = {
  accounts: "quota.accounts",
  categories: "quota.categories",
  schedules: "quota.schedules",
  debts: "quota.debts",
};

// the message for a full quota, or null for any other error
export const quotaMessage = (error) => {
  const data = error?.response?.data;
  if (error?.response?.status !== 409 || data?.code !== "QUOTA_EXCEEDED") return null;
  return i18n.t(QUOTA_KEYS[data.what] ?? "quota.other", { count: data.max });
};