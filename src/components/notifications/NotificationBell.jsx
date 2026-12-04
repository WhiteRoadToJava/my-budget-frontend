import React, { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import NotificationItem from "./NotificationItem";
import { useNotificationActions, useNotificationList, useUnreadCount } from "../../hooks/useNotifications";
import { badgeLabel } from "../../utils/notifications/notifications";
import { useDismiss } from "../../utils/useDismiss";
import styles from "../../styles/components/notifications/notifications.module.scss";
import i18n from "../../configuration/i18n";

const LATEST = 8;

const BellIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.7 21a2 2 0 0 1-3.4 0" />
  </svg>
);

// The bell in the top bar: the unread count, and the latest notifications under it
const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const navigate = useNavigate();
  const unread = useUnreadCount();
  const { items, isLoading } = useNotificationList(LATEST, open);
  const { read, readAll } = useNotificationActions();
  useDismiss(containerRef, open, () => setOpen(false), buttonRef);

  const openOne = (n) => {
    if (!n.read) read(n.id);
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  const label = unread > 0
    ? i18n.t("notifications.bellUnread", { count: unread })
    : i18n.t("notifications.title");

  return (
    <div className={styles.bell} ref={containerRef}>
      <button ref={buttonRef} type="button" className={styles.bellButton} onClick={() => setOpen((o) => !o)}
        aria-haspopup="true" aria-expanded={open} aria-label={label} title={label}>
        <BellIcon />
        {unread > 0 && <span className={styles.badge} aria-hidden="true">{badgeLabel(unread)}</span>}
      </button>

      {open && (
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <strong>{i18n.t("notifications.title")}</strong>
            {unread > 0 && (
              <button type="button" className={styles.link} onClick={() => readAll()}>
                {i18n.t("notifications.readAll")}
              </button>
            )}
          </div>

          {isLoading ? (
            <p className={styles.empty}>{i18n.t("notifications.loading")}</p>
          ) : items.length === 0 ? (
            <p className={styles.empty}>{i18n.t("notifications.empty")}</p>
          ) : (
            <ul className={styles.list}>
              {items.map((n) => <NotificationItem key={n.id} notification={n} onOpen={openOne} />)}
            </ul>
          )}

          <Link to="/user/notifications" className={styles.seeAll} onClick={() => setOpen(false)}>
            {i18n.t("notifications.seeAll")}
          </Link>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;