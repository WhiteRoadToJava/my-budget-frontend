import React from "react";
import { Link, useLocation } from "react-router-dom";
import styles from "../../styles/layout/sidebar/menuItem.module.scss";

export default function MenuItem({ item, isOpen, onClick }) {
  const location = useLocation();
  // `also`: other pages that belong to this item
  // `prefix`: pages under this item (a project's page under "Projects")
  const isActive = location.pathname === item.link || Boolean(item.also?.includes(location.pathname))
    || Boolean(item.prefix && location.pathname.startsWith(item.prefix));
  const menuItemClasses = [
    styles.menuItem,
    isActive ? styles.active : "",
    isOpen ? styles.open : styles.closed,
  ].filter(Boolean).join(" ");

  const content = (
    <div className={styles.item}>
      <div className={styles.menuIcon}>
        {item.icon
          ? React.cloneElement(item.icon, {
            fill: isActive ? "var(--on-accent)" : "var(--color-text-gray)",
          })
          : item.component || null}
      </div>
      {isOpen && <span className={styles.menuText}>{item.label}</span>}
    </div>
  );

  // `onSelect`: an action instead of a page (logout)
  if (item.onSelect) {
    return (
      <li className={menuItemClasses}>
        <button
          type="button"
          className={styles.linkWrapper}
          aria-label={isOpen ? undefined : item.label}
          onClick={() => {
            onClick?.();
            item.onSelect();
          }}
        >
          {content}
        </button>
      </li>
    );
  }

  return (
    <li className={menuItemClasses}>
      <Link to={item.link} className={styles.linkWrapper} onClick={onClick}>
        {content}
      </Link>
    </li>
  );
}