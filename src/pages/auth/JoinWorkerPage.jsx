import React, { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import AuthLanguageBar from "../../components/auth/AuthLanguageBar.jsx";
import MyBudgetLogo from "../../components/icons/logos/MyBudgetLogo.jsx";
import { useAuth } from "../../hooks/useAuth.jsx";
import { isInviteToken, savePendingInvite } from "../../utils/projects/workerInvite.js";
import styles from "../../styles/auth/login.module.scss";
import layout from "../../styles/pages/auth/login.module.scss";
import i18n from "../../configuration/i18n.js";

// The link a worker gets by WhatsApp: /join/worker/<token>.
// Signed in: straight to accepting. Otherwise the token is kept in the browser and the worker
// signs in or creates an account; after signing in he comes back to the invitation.
const JoinWorkerPage = () => {
  const { token } = useParams();
  const { currentUser, loading } = useAuth();
  const valid = isInviteToken(token);

  useEffect(() => {
    if (valid) savePendingInvite(token);
  }, [token, valid]);

  if (valid && !loading && currentUser) return <Navigate to={`/user/work/join/${token}`} replace />;

  return (
    <div className={layout.authLayout}>
      <AuthLanguageBar />
      <div className={styles.formContainer}>
        <div className={styles.brand}>
          <MyBudgetLogo size={48} large />
          <p className={styles.tagline}>{i18n.t("work.join.tagline")}</p>
        </div>
        <div className={styles.header}>
          <p>{valid ? i18n.t("work.join.title") : i18n.t("work.join.badLink")}</p>
        </div>
        {valid && (
          <div className={styles.lForm}>
            <p className={styles.joinHint}>{i18n.t("work.join.hint")}</p>
            <div className={styles.joinActions}>
              <Link className={styles.joinPrimary} to="/auth/login">{i18n.t("work.join.signIn")}</Link>
              <Link className={styles.joinSecondary} to="/auth/register">{i18n.t("work.join.register")}</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default JoinWorkerPage;