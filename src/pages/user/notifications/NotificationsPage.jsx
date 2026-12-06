import React from "react";
import { useNavigate } from "react-router-dom";
import NotificationItem from "../../../components/notifications/NotificationItem";
import PushToggle from "../../../components/pwa/PushToggle";
import { useNotificationActions, useNotificationList, useUnreadCount } from "../../../hooks/useNotifications";
import admin from "../../../styles/components/admin/admin.module.scss";
import styles from "../../../styles/components/notifications/notifications.module.scss";
import i18n from "../../../configuration/i18n";

// All the user's notifications (the latest 50; older ones are deleted after 90 days)
const NotificationsPage = () => {
  const navigate = useNavigate();
  const unread = useUnreadCount();
  const { items, isLoading, isError } = useNotificationList(50);
  const { read, readAll, remove } = useNotificationActions();

  const openOne = (n) => {
    if (!n.read) read(n.id);
    if (n.link) navigate(n.link);
  };

  return (
    <div className={admin.page}>
      <div className={styles.pageHeader}>
        <h2 className={admin.title}>{i18n.t("notifications.title")}</h2>
        {unread > 0 && (
          <button type="button" className={admin.quick} onClick={() => readAll()}>
            {i18n.t("notifications.readAll")}
          </button>
        )}
      </div>
      <p className={admin.muted} style={{ margin: 0 }}>{i18n.t("notifications.hint")}</p>
      <PushToggle />

      <section className={admin.card}>
        {items.length > 0 ? (
          <ul className={styles.list}>
            {items.map((n) => (
              <NotificationItem key={n.id} notification={n} onOpen={openOne} onDelete={(x) => remove(x.id)} />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>
            {i18n.t(isLoading ? "notifications.loading" : isError ? "notifications.loadError" : "notifications.empty")}
          </p>
        )}
      </section>
    </div>
  );
};

export default NotificationsPage;