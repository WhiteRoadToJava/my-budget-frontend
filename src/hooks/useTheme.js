import { useSyncExternalStore } from "react";
import { currentTheme, onThemeChange, setTheme } from "../configuration/theme";

// the chosen look ("light", "dark" or "auto") and a function to change it
export const useTheme = () => {
  const theme = useSyncExternalStore(onThemeChange, currentTheme, currentTheme);
  return [theme, setTheme];
};
