import React from "react";
import styles from "../../styles/layout/sidebar/sidebarTop.module.scss";
import MyBudgetLogo, { MyBudgetMark } from "../icons/logos/MyBudgetLogo";

// The top of the sidebar: the mark and the name when open, the mark alone when closed
export default function SidebarTop({ isOpen }) {
  return (
    <div className={styles.sidebarTop}>
      {isOpen ? (
        <div className={styles.openStyle}>
          <div className={styles.open}>
            <MyBudgetLogo size={34} />
          </div>
        </div>
      ) : (
        <div className={styles.closedStyle}>
          <MyBudgetMark size={34} />
        </div>
      )}
    </div>
  );
}