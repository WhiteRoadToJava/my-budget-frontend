import React, { useEffect, useRef, useState } from "react";
import Button from "../btns/Button";
import { MAX_MESSAGE, aboutLabel, messageTime, validateMessage } from "../../utils/projects/messages";
import styles from "../../styles/pages/projects/projects.module.scss";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import i18n from "../../configuration/i18n";

// A thread between a worker and the project owner, and the box to write the next message.
// me: "worker" or "owner" (whose messages are on the "mine" side).
// objection: the day or payment the worker is objecting to (shown above the box), or null.
// onResolve(message, text): the owner resolves an open objection, with the box's text as answer.
const MessageThread = ({
  messages = [], me, payments = [], loading, error, sending, onSend, objection, onCancelObjection, onResolve,
}) => {
  const [text, setText] = useState("");
  const [problem, setProblem] = useState("");
  const end = useRef(null);

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "nearest" });
  }, [messages.length]);

  const send = async (e) => {
    e.preventDefault();
    const key = validateMessage(text);
    if (key) return setProblem(i18n.t(key));
    setProblem("");
    if (await onSend(text)) setText("");
  };

  const resolve = async (message) => {
    if (await onResolve(message, text.trim())) setText("");
  };

  const mine = (m) => (me === "worker" ? m.fromWorker : !m.fromWorker);

  return (
    <div className={styles.thread}>
      {loading ? (
        <p className={formStyles.hint}>{i18n.t("buttons.loading")}</p>
      ) : messages.length === 0 ? (
        <p className={formStyles.hint}>{i18n.t(me === "worker" ? "workMessages.emptyWorker" : "workMessages.emptyOwner")}</p>
      ) : (
        <ol className={styles.messages} aria-label={i18n.t("workMessages.title")}>
          {messages.map((m) => {
            const about = aboutLabel(m, payments);
            const open = m.kind === "OBJECTION" && m.status === "OPEN";
            return (
              <li key={m.id} className={`${styles.message} ${mine(m) ? styles.messageMine : ""} ${about ? styles.messageObjection : ""}`}>
                {about && (
                  <span className={styles.messageAbout}>
                    {i18n.t(about.key, about.values)} · {i18n.t(open ? "workMessages.open" : "workMessages.resolved")}
                  </span>
                )}
                <span className={styles.messageText}>{m.text}</span>
                <span className={styles.messageTime}>{messageTime(m.createdAt, i18n.language)}</span>
                {open && onResolve && (
                  <button type="button" className={styles.linkButton} disabled={sending} onClick={() => resolve(m)}>
                    {i18n.t("workMessages.resolve")}
                  </button>
                )}
              </li>
            );
          })}
          <li ref={end} aria-hidden="true" />
        </ol>
      )}

      <form className={styles.composer} onSubmit={send} noValidate>
        {objection && (
          <p className={styles.objectionNote}>
            {i18n.t(objection.label.key, objection.label.values)}
            <button type="button" className={styles.linkButton} onClick={onCancelObjection}>{i18n.t("buttons.cancel")}</button>
          </p>
        )}
        <label className={styles.srOnly} htmlFor={`message-${me}`}>{i18n.t("workMessages.write")}</label>
        <textarea id={`message-${me}`} className={styles.messageBox} rows={3} maxLength={MAX_MESSAGE} value={text}
          placeholder={i18n.t(objection ? "workMessages.objectionPlaceholder" : "workMessages.placeholder")}
          onChange={(e) => { setText(e.target.value); setProblem(""); }} />
        {(problem || error) && <p className={formStyles.errorMessage} role="alert">{problem || error}</p>}
        <div className={styles.actions}>
          <Button type="submit" disabled={sending}
            text={sending ? i18n.t("buttons.loading") : i18n.t(objection ? "workMessages.sendObjection" : "workMessages.send")} />
        </div>
        {onResolve && <p className={formStyles.hint}>{i18n.t("workMessages.resolveHint")}</p>}
      </form>
    </div>
  );
};

export default MessageThread;