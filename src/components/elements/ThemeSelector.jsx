import React from "react";
import i18n from "../../configuration/i18n";
import { useTheme } from "../../hooks/useTheme";
import styles from "../../styles/elements/themeSelector.module.scss";
import { THEMES, markThemePending } from "../../configuration/theme";


const ICONS = {
  light: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  dark: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  ),
  auto: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" />
    </svg>
  ),
};

// Light / dark / auto as three small buttons with icons (the sign-in pages).
// The choice is kept on this device, and marked to be saved with the user after login,
// where it wins over the look saved before (themeAfterLogin).
// onChange: called after the look changes.
const ThemeSelector = ({ onChange }) => {
  const [theme, setTheme] = useTheme();

  const choose = (choice) => {
    if (choice === theme) return;
    setTheme(choice);
    markThemePending();
    onChange?.(choice);
  };

  return (
    <div className={styles.group} role="group" aria-label={i18n.t("theme.label")}>
      {THEMES.map((choice) => (
        <button
          key={choice}
          type="button"
          className={styles.option}
          aria-pressed={theme === choice}
          aria-label={i18n.t(`theme.${choice}`)}
          title={i18n.t(`theme.${choice}`)}
          onClick={() => choose(choice)}
        >
          {ICONS[choice]}
        </button>
      ))}
    </div>
  );
};

export default ThemeSelector;
