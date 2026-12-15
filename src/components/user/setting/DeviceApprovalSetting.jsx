import React from "react";
import { usePreferences, useUpdatePreferences } from "../../../hooks/usePreferences";
import { Choices } from "./PreferencesSection";
import styles from "../../../styles/pages/setting/settingPage.module.scss";
import i18n from "../../../configuration/i18n";

// On / off: a sign-in from a browser never used before needs the 6-digit code from the email.
const DeviceApprovalSetting = () => {
  const { preferences, isLoaded } = usePreferences();
  const { mutate, isPending } = useUpdatePreferences();
  // on unless the user turned it off
  const on = preferences.newDeviceApproval !== false;

  return (
    <div className={`${styles.section} ${styles.separated}`}>
      <Choices
        id="settings-device-approval"
        title={i18n.t("settings.security.deviceApproval")}
        options={[
          { value: "ON", label: i18n.t("settings.security.deviceApprovalOn") },
          { value: "OFF", label: i18n.t("settings.security.deviceApprovalOff") },
        ]}
        value={on ? "ON" : "OFF"}
        onChoose={(choice) => {
          if ((choice === "ON") !== on) mutate({ newDeviceApproval: choice === "ON" });
        }}
        disabled={!isLoaded || isPending}
      />
      <p className={styles.label}>{i18n.t("settings.security.deviceApprovalHint")}</p>
    </div>
  );
};

export default DeviceApprovalSetting;