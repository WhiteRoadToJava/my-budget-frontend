// Opening the app without internet: /auth/check can not reach the server, which is not
// a sign that the token is bad. The last checked user is kept, so the app still opens.
// Only an answer from the server (401/403) means "signed out".

const KEY = "authUser";

// the user from the login or /auth/check, without the token
export const rememberUser = (user, storage = localStorage) => {
  if (!user) return;
  // eslint-disable-next-line no-unused-vars
  const { jwtToken, ...rest } = user;
  storage.setItem(KEY, JSON.stringify(rest));
};

export const forgetUser = (storage = localStorage) => storage.removeItem(KEY);

// the user to keep when the refresh or /auth/check failed: only when nothing answered
// (no internet, server down) and a user was signed in here; null otherwise (signed out).
// The token itself is never kept on the device (it lives in memory and in an HttpOnly cookie).
export const userWhenOffline = (error, storage = localStorage) => {
  if (error?.response) return null;
  try {
    return JSON.parse(storage.getItem(KEY)) ?? null;
  } catch {
    return null;
  }
};
