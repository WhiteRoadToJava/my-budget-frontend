// The public Turnstile Site key; without it (local dev) no check is shown and the backend does not check.
export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || "";