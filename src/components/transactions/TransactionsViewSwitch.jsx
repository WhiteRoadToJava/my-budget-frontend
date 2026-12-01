import { NavLink } from "react-router-dom";
import styles from "../../styles/components/transactions/viewSwitch.module.scss";
import i18n from "../../configuration/i18n";

// The transactions as a list or as a calendar: two views of one menu item
const VIEWS = [
  { to: "/user/transactions", label: "transactionsPage.views.list" },
  { to: "/user/calendar", label: "transactionsPage.views.calendar" },
];

export default function TransactionsViewSwitch() {
  return (
    <nav className={styles.switch} aria-label={i18n.t("transactionsPage.views.label")}>
      {VIEWS.map((view) => (
        <NavLink key={view.to} to={view.to} end
          className={({ isActive }) => `${styles.view} ${isActive ? styles.active : ""}`}>
          {i18n.t(view.label)}
        </NavLink>
      ))}
    </nav>
  );
}