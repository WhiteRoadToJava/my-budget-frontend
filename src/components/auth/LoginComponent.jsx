"use client";
import styles from "../../styles/auth/login.module.scss";
import MyBudgetLogo from "../icons/logos/MyBudgetLogo"; import Button from "../../components/btns/Button";
import ResendActivation from "./ResendActivation.jsx";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import LoadingSpinner from "../displays/LoadingSpinner.jsx";
import { useAuth } from "../../contexts/AuthContext.jsx";
import i18n from "../../configuration/i18n.js";
import { minutesToWait } from "../../utils/auth/tooManyAttempts.js";
import Turnstile from "./Turnstile.jsx";
import { TURNSTILE_SITE_KEY } from "../../utils/auth/turnstile.js";
import PasswordInput from "../inputs/PasswordInput.jsx";
import DeviceCodeForm from "./DeviceCodeForm.jsx";
import { afterLoginPath } from "../../utils/projects/workerInvite.js";
import { forgetAccountDeleted, wasAccountDeleted } from "../../utils/user/deleteAccount.js";

export default function LoginComponent() {
  const [user, setUser] = useState({ username: "", password: "" });
  const [errorMessage, setErrorMessage] = useState("");
  // true when the backend answered 403 ACCOUNT_NOT_ACTIVATED
  const [needsActivation, setNeedsActivation] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // after wrong passwords the backend wants the Cloudflare check; a token works once
  const [wrongTries, setWrongTries] = useState(0);
  const [captchaNeeded, setCaptchaNeeded] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaRound, setCaptchaRound] = useState(0);
  // a new browser: the server sent a code by email, { challengeId, email }
  const [challenge, setChallenge] = useState(null);
  // the user just deleted the account: say so once
  const [accountDeleted] = useState(() => wasAccountDeleted());
  useEffect(() => forgetAccountDeleted(), []);
  const navigation = useNavigate();
  const { login, currentUser, loading } = useAuth();


  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUser((prevUser) => ({ ...prevUser, [name]: value }));
  };

  useEffect(() => {
    if (currentUser) {
      setIsLoading(loading);
      const role = currentUser.roles?.[0];
      switch (role) {
        case "ADMIN": navigation("/admin"); break;
        // a worker who opened an invitation link before signing in goes back to it
        case "USER": navigation(afterLoginPath()); break;

        default: navigation("/admin/dashboard");
      }
    }
    setIsLoading(loading);
  }, [currentUser, loading, navigation]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setNeedsActivation(false);
    if (captchaNeeded && TURNSTILE_SITE_KEY && !captchaToken) {
      setErrorMessage(i18n.t("captcha.needed"));
      return;
    }
    setIsLoading(true);
    try {
      const result = await login({ ...user, captchaToken });
      if (result?.deviceApproval) setChallenge(result.deviceApproval);
    } catch (error) {
      if (captchaNeeded) setCaptchaRound((r) => r + 1);
      const status = error.response?.status;
      const code = error.response?.data?.code;
      const wait = minutesToWait(error);
      if (status === 400 && code === "CAPTCHA_REQUIRED") {
        setCaptchaNeeded(true);
        setErrorMessage(i18n.t("captcha.needed"));
      } else if (wait !== null) {
        setErrorMessage(i18n.t("login.tooManyAttempts", { count: wait }));
      } else if (status === 403 && code === "ACCOUNT_DISABLED") {
        // turned off by the admin: activation or a new password will not help
        setErrorMessage(i18n.t("login.accountDisabled"));
      } else if (status === 403 && code === "ACCOUNT_NOT_ACTIVATED") {
        setNeedsActivation(true);
        setErrorMessage(i18n.t("activation.notActivated"));
      } else if (status === 401) {
        // the backend asks for the check from the second wrong password: show it already
        if (wrongTries + 1 >= 2) setCaptchaNeeded(true);
        setWrongTries((n) => n + 1);
        setErrorMessage(i18n.t("login.invalidCredentials"));
      } else {
        setErrorMessage(i18n.t("login.genericError"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.formContainer}>
      {/* who we are, in one line, above the form */}
      <div className={styles.brand}>
        <MyBudgetLogo size={48} large />
        <p className={styles.tagline}>{i18n.t("login.tagline")}</p>
      </div>
      <div className={styles.header}>
        <p>{challenge ? i18n.t("deviceCode.header") : i18n.t("login.header")}</p>
      </div>
      {accountDeleted && <p role="status" style={{ textAlign: "center" }}>{i18n.t("settings.data.delete.done")}</p>}
      <div className={styles.lForm}>
        {challenge ? (
          <DeviceCodeForm
            challenge={challenge}
            onBack={(message) => {
              setChallenge(null);
              setErrorMessage(message);
            }}
          />
        ) : (
          <form className={styles.form} onSubmit={handleSubmit}>
            <input className={styles.input} type="text" placeholder={i18n.t("login.username")} value={user.username} onChange={handleInputChange} name="username" autoComplete="username" required />
            <PasswordInput className={styles.input} placeholder={i18n.t("login.password")} value={user.password} name="password" onChange={handleInputChange} autoComplete="current-password" required />
            <Link to="/auth/forgot-password" className={styles.forgotPassword}>{i18n.t("login.forgotPassword")}</Link>
            {errorMessage && <p className={styles.errorMessage} role="alert">{errorMessage}</p>}
            {needsActivation && <ResendActivation email={user.username} />}
            {captchaNeeded && <Turnstile onToken={setCaptchaToken} round={captchaRound} />}
            {isLoading ? (
              <div className={styles.spinner}><LoadingSpinner /></div>
            ) : (
              <div className={styles.btnGroup}>
                <Button variant="primary" text={i18n.t("login.submit")} type="submit" paddingSize="12px 20px" fontSize="16px" />
              </div>
            )}
            <p className={styles.registerLink}>
              {i18n.t("login.noAccount")}{" "}
              <Link to="/auth/register">{i18n.t("login.registerLink")}</Link>
            </p>
            {/* the public page (public/privacy), outside the app; same tab, so the Android app keeps its mode */}
            <p className={styles.registerLink}><a href={`/privacy/#${i18n.language}`}>{i18n.t("settings.data.privacy")}</a></p>
          </form>
        )}
      </div>
    </div>
  );
}