import { useEffect, useRef } from "react";
import i18n from "../configuration/i18n";
import { clearLanguagePending, isLanguagePending, languageAfterLogin, saveLanguage } from "../configuration/languages";
import { usePreferences, useUpdatePreferences } from "./usePreferences";

// Keeps the app's language and the language saved on the server the same.
export const useLanguageSync = () => {
  const { preferences, isLoaded } = usePreferences();
  const { mutate } = useUpdatePreferences();
  const saved = preferences.language;
  const done = useRef(false);

  // after login, once (UserLayout mounts again after each login): the rules are languageAfterLogin.
  // A language chosen on the sign-in page wins over the one saved before.
  useEffect(() => {
    if (!isLoaded || done.current) return;
    done.current = true;
    const { apply, save } = languageAfterLogin({ pending: isLanguagePending(), current: i18n.language, saved });
    clearLanguagePending();
    if (apply) {
      i18n.changeLanguage(apply);
      saveLanguage(apply);
    }
    if (save) mutate({ language: save });
  }, [isLoaded, saved, mutate]);

  // a change from the navbar or the settings page is saved on the server
  useEffect(() => {
    if (!isLoaded) return undefined;
    const save = (code) => {
      if (code !== saved) mutate({ language: code });
    };
    i18n.on("languageChanged", save);
    return () => i18n.off("languageChanged", save);
  }, [isLoaded, saved, mutate]);
};