import { useEffect, useRef } from "react";
import {
  clearThemePending,
  fromServerTheme,
  isThemePending,
  setTheme,
  storedTheme,
  themeAfterLogin,
  toServerTheme,
} from "../configuration/theme";
import { usePreferences, useUpdatePreferences } from "./usePreferences";

// After login, makes the look on this device and the look saved with the user agree,
// once per login (UserLayout mounts again after each login). The rules: themeAfterLogin.
// Later changes come from Settings, which applies and saves them itself.
export const useThemeSync = () => {
  const { preferences, isLoaded } = usePreferences();
  const { mutate } = useUpdatePreferences();
  const done = useRef(false);

  useEffect(() => {
    if (!isLoaded || done.current) return;
    done.current = true;
    const { apply, save } = themeAfterLogin({
      pending: isThemePending(),
      local: storedTheme(),
      saved: fromServerTheme(preferences.theme),
    });
    clearThemePending();
    if (apply) setTheme(apply);
    if (save) mutate({ theme: toServerTheme(save) });
  }, [isLoaded, preferences.theme, mutate]);
};