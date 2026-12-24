import { minutesToWait } from "../auth/tooManyAttempts";

// why the account was not deleted: the i18n key to show, with its values
export const deleteAccountError = (error) => {
  const code = error?.response?.data?.code;
  if (code === "WRONG_PASSWORD") return { key: "settings.security.currentWrong" };
  if (code === "ADMIN_ACCOUNT") return { key: "settings.data.delete.admin" };
  const wait = minutesToWait(error);
  if (wait !== null) return { key: "login.tooManyAttempts", values: { count: wait } };
  return { key: "settings.data.delete.error" };
};

// The sign-in page says once that the account is gone. In sessionStorage: the page may be
// loaded again on the way there, and the app's state is lost then.
const KEY = "accountDeleted";

export const markAccountDeleted = (storage = sessionStorage) => {
  try {
    storage.setItem(KEY, "1");
  } catch {
    // storage is blocked: only the message is missing
  }
};
export const wasAccountDeleted = (storage = sessionStorage) => {
  try {
    return storage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
export const forgetAccountDeleted = (storage = sessionStorage) => {
  try {
    storage.removeItem(KEY);
  } catch {
    // nothing was saved
  }
};