import React, { useEffect, useState } from "react";
import Button from "../btns/Button";
import LoadingSpinner from "../displays/LoadingSpinner.jsx";
import { useAuth } from "../../contexts/AuthContext.jsx";
import i18n from "../../configuration/i18n.js";
import { deviceCodeMessage, RESEND_SECONDS } from "../../utils/auth/deviceCode.js";
import styles from "../../styles/auth/login.module.scss";

// The second step of a sign-in from a new browser: the 6-digit code from the email.
// challenge: { challengeId, email } from the login answer. onBack: to the password again.
const DeviceCodeForm = ({ challenge, onBack }) => {
  const { verifyDevice, resendDeviceCode } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  // a new code at most once a minute (the server checks too)
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!/^\d{6}$/.test(code)) {
      setError(i18n.t("deviceCode.sixDigits"));
      return;
    }
    setBusy(true);
    try {
      // signed in: the login page moves on by itself (currentUser)
      await verifyDevice(challenge.challengeId, code);
    } catch (err) {
      const { key, restart } = deviceCodeMessage(err);
      if (restart) {
        onBack(i18n.t(key));
        return;
      }
      setError(i18n.t(key));
      setBusy(false);
    }
  };

  const resend = async () => {
    setError("");
    setInfo("");
    try {
      await resendDeviceCode(challenge.challengeId);
      setInfo(i18n.t("deviceCode.sent"));
      setWait(RESEND_SECONDS);
    } catch (err) {
      const { key, restart } = deviceCodeMessage(err);
      if (restart) onBack(i18n.t(key));
      else setError(i18n.t(key));
    }
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <p className={styles.tagline} role="status">
        {i18n.t("deviceCode.intro")} <bdi dir="ltr">{challenge.email}</bdi>
      </p>
      <input
        className={`${styles.input} ${styles.codeInput}`}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        dir="ltr"
        placeholder="000000"
        aria-label={i18n.t("deviceCode.label")}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        autoFocus
      />
      {error && <p className={styles.errorMessage} role="alert">{error}</p>}
      {info && <p className={styles.tagline} role="status">{info}</p>}
      {busy ? (
        <div className={styles.spinner}><LoadingSpinner /></div>
      ) : (
        <div className={styles.btnGroup}>
          <Button variant="primary" text={i18n.t("deviceCode.submit")} type="submit" paddingSize="12px 20px" fontSize="16px" />
        </div>
      )}
      <p className={styles.registerLink}>
        <button type="button" className={styles.linkButton} onClick={resend} disabled={wait > 0}>
          {wait > 0 ? i18n.t("deviceCode.resendIn", { count: wait }) : i18n.t("deviceCode.resend")}
        </button>
        {" · "}
        <button type="button" className={styles.linkButton} onClick={() => onBack("")}>
          {i18n.t("deviceCode.back")}
        </button>
      </p>
    </form>
  );
};

export default DeviceCodeForm;