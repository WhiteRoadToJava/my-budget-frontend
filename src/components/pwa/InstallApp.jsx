import React, { useState, useSyncExternalStore } from "react";
import {
  canPromptInstall, installState, isInAppBrowser, isIos, isStandalone, promptInstall, subscribeInstall,
} from "../../utils/pwa/install";
import admin from "../../styles/components/admin/admin.module.scss";
import styles from "../../styles/pages/guide/guide.module.scss";
import i18n from "../../configuration/i18n";

// "Download the app" in the guide: the install button where the browser has one,
// the Share steps on an iPhone, "open in Chrome or Safari" in Facebook's browser,
// the browser menu elsewhere, or "installed".
const InstallApp = () => {
  const canPrompt = useSyncExternalStore(subscribeInstall, canPromptInstall, () => false);
  const [accepted, setAccepted] = useState(false);
  const [copied, setCopied] = useState(false);
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  const state = accepted ? "installed" : installState({
    canPrompt, ios: isIos(ua), standalone: isStandalone(), inApp: isInAppBrowser(ua),
  });

  const install = async () => setAccepted(await promptInstall());
  const copy = async () => {
    const link = `${window.location.origin}/#install`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt("", link);
    }
  };

  return (
    <div className={styles.install} role="group" aria-label={i18n.t("pwa.app.title")}>
      <p className={styles.installTitle}>{i18n.t("pwa.app.title")}</p>
      {state === "prompt" && (
        <>
          <button type="button" className={admin.quick} onClick={install}>{i18n.t("pwa.app.download")}</button>
          <p className={styles.installHint}>{i18n.t("pwa.app.promptHint")}</p>
        </>
      )}
      {state === "ios" && (
        <ol className={styles.steps}>
          <li>{i18n.t("pwa.app.ios1")}</li>
          <li>{i18n.t("pwa.app.ios2")}</li>
          <li>{i18n.t("pwa.app.ios3")}</li>
        </ol>
      )}
      {state === "inapp" && (
        <>
          <p>{i18n.t("pwa.app.inApp")}</p>
          <button type="button" className={admin.quick} onClick={copy}>
            {copied ? i18n.t("pwa.app.copied") : i18n.t("pwa.app.copy")}
          </button>
        </>
      )}
      {state === "manual" && <p>{i18n.t("pwa.app.manual")}</p>}
      {state === "installed" && <p>{i18n.t("pwa.app.installed")}</p>}
    </div>
  );
};

export default InstallApp;
