// The access token: short (15 minutes) and kept only in this page's memory, never in
// localStorage, so a script injected into the page can't read a token that lasts.
// A new page gets one from the refresh cookie (HttpOnly, sent only to /api/auth): see
// refreshAccessToken in api/axios.js.

let accessToken = null;

export const getAccessToken = () => accessToken;

export const setAccessToken = (token) => {
  accessToken = token || null;
};

export const clearAccessToken = () => {
  accessToken = null;
};

// The old version kept the token in localStorage. It is taken out once (and used until it
// expires, while that browser has no refresh cookie yet).
export const takeLegacyToken = (storage = localStorage) => {
  try {
    const token = storage.getItem("token");
    storage.removeItem("token");
    return token;
  } catch {
    return null;
  }
};

// Runs fn with a lock shared by the app's tabs: one tab refreshes at a time, so two tabs
// never send the same refresh token (the second would be refused as a reused one).
export const withRefreshLock = (fn, locks = typeof navigator !== "undefined" ? navigator.locks : undefined) =>
  locks?.request ? locks.request("mybudget-refresh", fn) : fn();