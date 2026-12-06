import React, { useState, useSyncExternalStore } from "react";
import {
  DISMISS_KEY, canPromptInstall, installBannerFor, isIos, isStandalone, promptInstall, subscribeInstall,
} from "../../utils/pwa/install";
import styles from "../../styles/components/admin/subscriptionBanner.module.scss";
import i18n from "../../configuration/i18n";

const readDismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
};

// "Install MyBudget on your phone": a button where the browser can install it,
// the Share-menu steps on an iPhone. "Later" hides it on this device.
const InstallBanner = () => {
  const canPrompt = useSyncExternalStore(subscribeInstall, canPromptInstall, () => false);
  const [dismissed, setDismissed] = useState(readDismissed);
  const kind = installBannerFor({
    canPrompt,
    ios: isIos(navigator.userAgent),
    standalone: isStandalone(),
    dismissed,
  });
  if (!kind) return null;

  const later = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // private mode: hidden until the next visit
    }
    setDismissed(true);
  };

  return (
    <div className={styles.banner} role="status">
      <p className={styles.text}>{i18n.t(kind === "ios" ? "pwa.installIos" : "pwa.install")}</p>
      <span style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        {kind === "prompt" && (
          <button type="button" className={styles.action} style={{ border: "none", cursor: "pointer" }}
            onClick={() => promptInstall()}>
            {i18n.t("pwa.installButton")}
          </button>
        )}
        <button type="button" className={styles.action}
          style={{ border: "none", cursor: "pointer", background: "transparent", color: "inherit" }}
          onClick={later}>
          {i18n.t("pwa.later")}
        </button>
      </span>
    </div>
  );
};

export default InstallBanner;
