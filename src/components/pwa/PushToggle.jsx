import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getPushPublicKey } from "../../api/pushService";
import { currentSubscription, disablePush, enablePush, pushSupport } from "../../utils/pwa/push";
import styles from "../../styles/components/admin/subscriptionBanner.module.scss";
import i18n from "../../configuration/i18n";

const buttonStyle = { border: "none", cursor: "pointer" };

// "Notifications on this phone": on the notifications page. Hidden when the server has no keys.
const PushToggle = () => {
  const { data: publicKey } = useQuery({ queryKey: ["pushKey"], queryFn: getPushPublicKey, staleTime: Infinity });
  const [support, setSupport] = useState(() => pushSupport());
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    currentSubscription().then((s) => alive && setOn(Boolean(s))).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!publicKey) return null;

  const toggle = async () => {
    setBusy(true);
    setFailed(false);
    try {
      if (on) {
        await disablePush();
        setOn(false);
      } else {
        const done = await enablePush();
        setOn(done);
        setSupport(pushSupport());
        if (!done && pushSupport() !== "denied") setFailed(true);
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const text = support === "install-first" ? "push.installFirst"
    : support === "unsupported" ? "push.unsupported"
      : support === "denied" ? "push.denied"
        : on ? "push.on" : "push.off";

  return (
    <div className={styles.banner} data-tone={support === "denied" ? "warning" : undefined} role="status">
      <p className={styles.text}>
        {i18n.t(text)}
        {failed && <span style={{ display: "block" }}>{i18n.t("push.failed")}</span>}
      </p>
      {support === "ready" && (
        <button type="button" className={styles.action} style={buttonStyle} onClick={toggle} disabled={busy}>
          {i18n.t(on ? "push.turnOff" : "push.turnOn")}
        </button>
      )}
    </div>
  );
};

export default PushToggle;
