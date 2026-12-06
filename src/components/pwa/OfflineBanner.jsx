import React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useOnline } from "../../hooks/useOnline";
import { lastUpdatedOf, lastUpdatedParts } from "../../utils/pwa/offlineCache";
import { dateFnsLocale } from "../../utils/dates";
import styles from "../../styles/components/admin/subscriptionBanner.module.scss";
import i18n from "../../configuration/i18n";

// Top of the user pages while there is no internet: the data shown is the last one
// saved on the device, and when it was loaded
const OfflineBanner = () => {
  const online = useOnline();
  const queryClient = useQueryClient();
  if (online) return null;

  const parts = lastUpdatedParts(lastUpdatedOf(queryClient.getQueryCache().getAll()));
  const locale = dateFnsLocale(i18n.language);
  const time = parts && format(parts.at, "HH:mm", { locale });
  const when = !parts ? null
    : parts.day === "today" ? i18n.t("pwa.today", { time })
      : parts.day === "yesterday" ? i18n.t("pwa.yesterday", { time })
        : `${format(parts.at, "d MMM", { locale })} ${time}`;

  return (
    <div className={styles.banner} data-tone="warning" role="status">
      <p className={styles.text}>
        {when ? i18n.t("pwa.offlineSaved", { when }) : i18n.t("pwa.offline")}
      </p>
    </div>
  );
};

export default OfflineBanner;
