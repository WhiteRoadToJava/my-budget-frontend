import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext.jsx";
import { SUPPORT_WHATSAPP, whatsappLink } from "../../utils/subscription/subscription";
import {
  SUPPORT_MAX_LENGTH, SUPPORT_TOPICS, buildSupportMessage, validateSupport,
} from "../../utils/support/support";
import styles from "../../styles/components/admin/admin.module.scss";
import sheet from "../../styles/components/forms/formSheet.module.scss";
import i18n from "../../configuration/i18n";
import { isAndroidApp } from "../../utils/pwa/androidApp";

// Support: the user picks a topic and writes; WhatsApp opens with the message, the email
// of the account and the language, and the answer comes in WhatsApp. Nothing is saved here.
const SupportPage = () => {
  const { currentUser } = useAuth();
  const [topic, setTopic] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const send = (e) => {
    e.preventDefault();
    const problem = validateSupport({ topic, text });
    if (problem) {
      setError(i18n.t(problem, { count: SUPPORT_MAX_LENGTH }));
      return;
    }
    setError("");
    const message = buildSupportMessage(
      { topic, text, email: currentUser?.username, language: i18n.language },
      (key) => i18n.t(key),
    );
    const link = whatsappLink(SUPPORT_WHATSAPP, message);
    if (link) window.open(link, "_blank", "noopener,noreferrer");
  };

  return (
    <div className={styles.page}>
      <h2 className={styles.title}>{i18n.t("support.title")}</h2>

      <section className={styles.card} aria-labelledby="support-guide">
        <h3 id="support-guide" className={styles.cardTitle}>{i18n.t("support.guideTitle")}</h3>
        <p className={styles.muted} style={{ margin: 0 }}>{i18n.t("support.guideHint")}</p>
        <div className={styles.actions}>
          <Link className={styles.quick} to="/user/guide">{i18n.t("support.guideInApp")}</Link>
          {/* the public guide pages (public/help), a plain page outside the app; not in the Android
              app: they link to the landing page, which has the price and the ways to pay */}
          {!isAndroidApp() && (
            <a className={styles.quick} href="/help/" target="_blank" rel="noopener">{i18n.t("support.guideLink")}</a>
          )}
        </div>
      </section>

      <section className={styles.card} aria-labelledby="support-ask">
        <h3 id="support-ask" className={styles.cardTitle}>{i18n.t("support.ask")}</h3>
        <p className={styles.muted} style={{ margin: 0 }}>{i18n.t("support.hint")}</p>

        <form onSubmit={send} noValidate style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
          <div className={sheet.field} role="group" aria-labelledby="support-topic">
            <span id="support-topic" className={sheet.label}>{i18n.t("support.topicLabel")}</span>
            <div className={styles.actions}>
              {SUPPORT_TOPICS.map((key) => (
                <button key={key} type="button" className={styles.quick} aria-pressed={topic === key}
                  onClick={() => { setTopic(key); setError(""); }}>
                  {i18n.t(`support.topics.${key}`)}
                </button>
              ))}
            </div>
          </div>

          <div className={sheet.field}>
            <label className={sheet.label} htmlFor="support-text">{i18n.t("support.messageLabel")}</label>
            <textarea id="support-text" className={sheet.textarea} rows={6} maxLength={SUPPORT_MAX_LENGTH}
              value={text} onChange={(e) => { setText(e.target.value); setError(""); }}
              placeholder={i18n.t("support.placeholder")} />
            <span className={sheet.hint}>
              {i18n.t("support.counter", { count: text.length, max: SUPPORT_MAX_LENGTH })}
            </span>
          </div>

          <p className={styles.muted} style={{ margin: 0 }}>{i18n.t("support.privacy")}</p>
          {error && <p className={sheet.error} role="alert">{error}</p>}

          <div className={styles.actions}>
            <button type="submit" className={styles.whatsapp}>{i18n.t("support.send")}</button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default SupportPage;