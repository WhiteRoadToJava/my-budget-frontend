// The app's languages. Arabic is the main language: new visitors start in Arabic.
// Names are written in their own language, so everyone finds theirs.
export const LANGUAGES = [
  { code: "ar", native: "العربية", short: "ع", dir: "rtl" },
  { code: "en", native: "English", short: "EN", dir: "ltr" },
  { code: "sv", native: "Svenska", short: "SV", dir: "ltr" },
];

export const DEFAULT_LANGUAGE = "ar";

// the saved choice; "sw" was stored by an older version of the selector
export const storedLanguage = () => {
  try {
    const saved = localStorage.getItem("language");
    const code = saved === "sw" ? "sv" : saved;
    return LANGUAGES.some((l) => l.code === code) ? code : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
};

export const saveLanguage = (code) => {
  try {
    localStorage.setItem("language", code);
  } catch {
    // private mode: the choice lasts until the page is closed
  }
};


// set when the language was chosen on the sign-in pages: after login it goes to the server
const PENDING_KEY = "languagePending";

export const markLanguagePending = () => {
  try {
    localStorage.setItem(PENDING_KEY, "1");
  } catch {
    // private mode: the choice stays on this device only
  }
};

export const isLanguagePending = () => {
  try {
    return localStorage.getItem(PENDING_KEY) === "1";
  } catch {
    return false;
  }
};

export const clearLanguagePending = () => {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    // nothing to clear
  }
};

// What to do once the user's saved language is known after login. The last choice wins:
// - chosen on the sign-in page (pending): keep it, and save it with the user
// - nothing chosen there: use the language saved with the user
// - nothing saved yet: save the current one (the emails need a language)
// Returns { apply: language to show or null, save: language to send to the server or null }.
export const languageAfterLogin = ({ pending, current, saved }) => {
  if (pending) return { apply: null, save: current === saved ? null : current };
  if (!saved) return { apply: null, save: current };
  if (saved !== current) return { apply: saved, save: null };
  return { apply: null, save: null };
};