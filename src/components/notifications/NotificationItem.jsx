import React from "react";
import { notificationText, notificationTone, whenLabel } from "../../utils/notifications/notifications";
import styles from "../../styles/components/notifications/notifications.module.scss";
import i18n from "../../configuration/i18n";

// One notification: the dot, the text and the time. A click opens its page (and marks it read).
// onDelete is given on the notifications page only.
const NotificationItem = ({ notification, onOpen, onDelete }) => {
  const { type, read, createdAt } = notification;
  return (
    <li className={styles.item} data-read={read}>
      <button type="button" className={styles.itemButton} onClick={() => onOpen(notification)}>
        <span className={styles.dot} data-tone={notificationTone(type)} aria-hidden="true" />
        <span className={styles.itemText}>
          <span>{notificationText(notification, i18n.t, i18n.language)}</span>
          <time className={styles.time} dateTime={createdAt}>{whenLabel(createdAt, i18n.t, i18n.language)}</time>
        </span>
        {!read && <span className={styles.srOnly}>{i18n.t("notifications.unread")}</span>}
      </button>
      {onDelete && (
        <button type="button" className={styles.delete} onClick={() => onDelete(notification)}
          aria-label={i18n.t("notifications.delete")} title={i18n.t("notifications.delete")}>
          ×
        </button>
      )}
    </li>
  );
};

export default NotificationItem;