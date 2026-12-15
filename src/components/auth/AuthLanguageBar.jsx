import React from "react";
import LanguageSelector from "../elements/LanguageSelector";
import ThemeSelector from "../elements/ThemeSelector";
import styles from "../../styles/pages/auth/login.module.scss";

// the language and the look (light / dark / auto) on the sign-in, register and password pages;
// before login the look is kept on the device, and saved with the user after login (useThemeSync)
const AuthLanguageBar = () => (
  <div className={styles.languageBar}>
    <ThemeSelector />
    <LanguageSelector beforeLogin />
  </div>
);

export default AuthLanguageBar;
