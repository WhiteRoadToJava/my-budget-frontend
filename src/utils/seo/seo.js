// The pages search engines may index; the app behind the login is left out.
export const PUBLIC_PATHS = ["/", "/home", "/login", "/auth/login", "/auth/register", "/auth/forgot-password"];

export const isPublicPath = (pathname = "") => {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return PUBLIC_PATHS.includes(path);
};

export const SITE = "https://mybudget.win";

// the one address of a public page: /home and /login are the same pages as / and /auth/login
const SAME_PAGE = { "/home": "/", "/login": "/auth/login" };

export const canonicalUrl = (pathname = "/") => {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return SITE + (SAME_PAGE[path] ?? path);
};