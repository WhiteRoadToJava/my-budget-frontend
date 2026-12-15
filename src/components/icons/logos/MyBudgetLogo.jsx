import React from "react";
import styles from "../../../styles/components/logo/myBudgetLogo.module.scss";

// The MyBudget mark: three rising bars, the same as the site icon (public/favicon.svg).
export const MyBudgetMark = ({ size = 32, className }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
    <rect width="64" height="64" rx="14" fill="#151b2d" />
    <rect x="13" y="34" width="9" height="17" rx="2.5" fill="#dabdff" />
    <rect x="27.5" y="25" width="9" height="26" rx="2.5" fill="#5aa9ff" />
    <rect x="42" y="15" width="9" height="36" rx="2.5" fill="#d6ff41" />
  </svg>
);

// The mark and the name (the open sidebar, the login page). The name stays left to right
// in every language. large: a bigger name, for the login page.
const MyBudgetLogo = ({ size = 32, className = "", large = false }) => (
  <span className={`${styles.logo} ${large ? styles.large : ""} ${className}`} dir="ltr">
    <MyBudgetMark size={size} />
    <span className={styles.name}>MyBudget</span>
  </span>
);
export default MyBudgetLogo;