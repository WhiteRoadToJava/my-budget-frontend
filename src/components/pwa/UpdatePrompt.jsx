import React from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import styles from "../../styles/components/admin/subscriptionBanner.module.scss";
import i18n from "../../configuration/i18n";

// The service worker: registered once for the whole app. When a new version is
// published, the user chooses when to reload into it (a form being filled is not lost).
const UpdatePrompt = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(url, registration) {
      // look for a new version every hour while the app stays open
      if (registration) setInterval(() => registration.update(), 60 * 60 * 1000);
    },
  });

  if (!needRefresh && !offlineReady) return null;

  const close = () => {
    setNeedRefresh(false);
    setOfflineReady(false);
  };

  return (
    <div className={styles.banner} role="status"
      style={{ position: "fixed", insetInline: "1rem", bottom: "1rem", zIndex: 1000, margin: 0 }}>
      <p className={styles.text}>{i18n.t(needRefresh ? "pwa.newVersion" : "pwa.offlineReady")}</p>
      <span style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        {needRefresh && (
          <button type="button" className={styles.action} style={{ border: "none", cursor: "pointer" }}
            onClick={() => updateServiceWorker(true)}>
            {i18n.t("pwa.update")}
          </button>
        )}
        <button type="button" className={styles.action}
          style={{ border: "none", cursor: "pointer", background: "transparent", color: "inherit" }}
          onClick={close}>
          {i18n.t(needRefresh ? "pwa.later" : "pwa.ok")}
        </button>
      </span>
    </div>
  );
};

export default UpdatePrompt;
