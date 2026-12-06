import React from "react";
import { useOnline } from "../../hooks/useOnline";
import styles from "../../styles/components/admin/subscriptionBanner.module.scss";
import i18n from "../../configuration/i18n";

// Top of the user pages while there is no internet
const OfflineBanner = () => {
  const online = useOnline();
  if (online) return null;
  return (
    <div className={styles.banner} data-tone="warning" role="status">
      <p className={styles.text}>{i18n.t("pwa.offline")}</p>
    </div>
  );
};

export default OfflineBanner;
