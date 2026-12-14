import { useEffect } from "react";
import { fromServerTheme, setTheme, storedTheme, toServerTheme } from "../configuration/theme";
import { usePreferences, useUpdatePreferences } from "./usePreferences";

// Keeps the look on this device and the look saved on the server the same.
// After login: the saved look is applied; when none is saved yet, the one on this device
// (chosen on the login page, or the default light) is saved.
export const useThemeSync = () => {
  const { preferences, isLoaded } = usePreferences();
  const { mutate } = useUpdatePreferences();
  const saved = fromServerTheme(preferences.theme);

  useEffect(() => {
    if (!isLoaded) return;
    if (saved) {
      if (saved !== storedTheme()) setTheme(saved);
    } else {
      mutate({ theme: toServerTheme(storedTheme() ?? "light") });
    }
  }, [isLoaded, saved, mutate]);
};
