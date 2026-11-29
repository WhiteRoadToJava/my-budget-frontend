// The server answers 429 when there were too many tries: TOO_MANY_ATTEMPTS after wrong
// passwords for one email (body.retryAfter), RATE_LIMITED for too many requests from one
// address (Retry-After header). Both give the seconds to wait.

// whole minutes to wait (at least 1), or null when the error is not a 429
export const minutesToWait = (error) => {
  if (error?.response?.status !== 429) return null;
  const seconds = Number(error.response.data?.retryAfter ?? error.response.headers?.["retry-after"]);
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds / 60) : 1;
};