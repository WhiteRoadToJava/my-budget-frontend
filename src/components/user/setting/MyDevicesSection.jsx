import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getDevices, signOutDevice, signOutOtherDevices } from "../../../api/deviceService";
import styles from "../../../styles/pages/setting/settingPage.module.scss";
import i18n from "../../../configuration/i18n";

const DEVICES = ["devices"];

const when = (value) => (value ? new Date(value).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" }) : "—");

// "My devices": every browser the user signed in from, this one marked. Signing a device out
// ends its login there, and the next sign-in from it needs the email code again.
const MyDevicesSection = () => {
  const queryClient = useQueryClient();
  const { data: devices = [], isLoading, isError } = useQuery({ queryKey: DEVICES, queryFn: getDevices });
  const refresh = () => queryClient.invalidateQueries({ queryKey: DEVICES });

  const one = useMutation({ mutationFn: signOutDevice, onSettled: refresh });
  const others = useMutation({ mutationFn: signOutOtherDevices, onSettled: refresh });
  const busy = one.isPending || others.isPending;
  const hasOthers = devices.some((d) => !d.current);

  const signOutOne = (device) => {
    if (window.confirm(i18n.t("settings.devices.confirmOne", { name: device.name }))) one.mutate(device.id);
  };
  const signOutOthers = () => {
    if (window.confirm(i18n.t("settings.devices.confirmOthers"))) others.mutate();
  };

  return (
    <section className={`${styles.section} ${styles.separated}`} aria-labelledby="settings-devices-title">
      <h2 className={styles.sectionTitle} id="settings-devices-title">{i18n.t("settings.devices.title")}</h2>
      <p className={styles.label}>{i18n.t("settings.devices.hint")}</p>

      {isLoading && <p>{i18n.t("messages.loading")}</p>}
      {isError && <p className={styles.error}>{i18n.t("settings.devices.loadError")}</p>}
      {(one.isError || others.isError) && <p className={styles.error} role="alert">{i18n.t("settings.saveError")}</p>}

      <ul className={styles.deviceList}>
        {devices.map((device) => (
          <li key={device.id} className={styles.device}>
            <div className={styles.deviceText}>
              <strong dir="ltr">{device.name}</strong>
              {device.current && <span className={styles.deviceBadge}>{i18n.t("settings.devices.thisDevice")}</span>}
              <span className={styles.label}>
                {i18n.t("settings.devices.lastUsed")}: <bdi>{when(device.lastUsedAt)}</bdi>
                {" · "}
                {i18n.t("settings.devices.added")}: <bdi>{when(device.createdAt)}</bdi>
              </span>
            </div>
            {!device.current && (
              <button type="button" className={styles.choice} onClick={() => signOutOne(device)} disabled={busy}>
                {i18n.t("settings.devices.signOut")}
              </button>
            )}
          </li>
        ))}
      </ul>

      {hasOthers && (
        <div className={styles.actions}>
          <button type="button" className={styles.choice} onClick={signOutOthers} disabled={busy}>
            {i18n.t("settings.devices.signOutOthers")}
          </button>
        </div>
      )}
    </section>
  );
};

export default MyDevicesSection;