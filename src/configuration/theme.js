// The look of the app: "light", "dark" or "auto" (follows the device).
// Light is the default. The choice is kept on the device (also before login) and,
// after login, with the user's preferences on the server (see useThemeSync).
// public/theme-init.js applies the saved choice before the page is drawn, so it does not flash.

export const THEMES = ["light", "dark", "auto"];
export const DEFAULT_THEME = "light";

const KEY = "theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";
// the phone's status bar color for each look; the same as --primary-bg
const BAR_COLORS = { light: "#f3f5f9", dark: "#0b1020" };

const listeners = new Set();

const darkMedia = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(DARK_QUERY)
    : null;

// the saved choice, or null when none was made on this device
export const storedTheme = () => {
  try {
    const saved = localStorage.getItem(KEY);
    return THEMES.includes(saved) ? saved : null;
  } catch {
    return null;
  }
};

export const currentTheme = () => storedTheme() ?? DEFAULT_THEME;

// "auto" becomes light or dark by the device setting
export const resolveTheme = (choice, deviceIsDark = Boolean(darkMedia()?.matches)) =>
  choice === "dark" || (choice === "auto" && deviceIsDark) ? "dark" : "light";

export const applyTheme = (choice = currentTheme()) => {
  const look = resolveTheme(choice);
  document.documentElement.dataset.theme = look;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLORS[look]);
  return look;
};

export const setTheme = (choice) => {
  if (!THEMES.includes(choice)) return;
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // private mode: the choice lasts until the page is closed
  }
  applyTheme(choice);
  listeners.forEach((listener) => listener(choice));
};

export const onThemeChange = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// the server keeps LIGHT / DARK / AUTO
export const toServerTheme = (choice) => (THEMES.includes(choice) ? choice.toUpperCase() : null);
export const fromServerTheme = (value) => {
  const choice = typeof value === "string" ? value.toLowerCase() : null;
  return THEMES.includes(choice) ? choice : null;
};

// with "auto", follow the device when its setting changes
export const startTheme = () => {
  applyTheme();
  darkMedia()?.addEventListener?.("change", () => {
    if (currentTheme() === "auto") applyTheme("auto");
  });
};
