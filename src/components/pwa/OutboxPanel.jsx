import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../contexts/AuthContext";
import { useOnline } from "../../hooks/useOnline";
import {
  itemSummary, itemsOf, loadOutbox, outboxSnapshot, removeFromOutbox, subscribeOutbox, updateOutboxItem,
} from "../../utils/pwa/outbox";
import { flushOutbox } from "../../utils/pwa/outboxSender";
import { formatAmount } from "../../utils/currencies/amountFormat";
import styles from "../../styles/components/admin/subscriptionBanner.module.scss";
import i18n from "../../configuration/i18n";

const SEND_EVERY_MS = 30 * 1000;

const buttonStyle = { border: "none", cursor: "pointer" };
const quietStyle = { ...buttonStyle, background: "transparent", color: "inherit" };

// The rows waiting to be sent: how many, send now, and the list. A row the server refused
// stays with its reason until the user removes it (and enters it again if needed).
const OutboxPanel = () => {
  const { currentUser } = useAuth();
  const user = currentUser?.username;
  const queryClient = useQueryClient();
  const online = useOnline();
  const all = useSyncExternalStore(subscribeOutbox, outboxSnapshot, outboxSnapshot);
  const items = user ? itemsOf(all, user) : [];
  const waiting = items.filter((i) => i.status === "pending").length;
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const send = useCallback(async () => {
    setSending(true);
    try {
      await flushOutbox({ user, queryClient });
    } finally {
      setSending(false);
    }
  }, [user, queryClient]);

  // read the queue once, send when the app opens, when the internet comes back, and every 30 s
  useEffect(() => {
    loadOutbox().then(() => send());
  }, [send]);
  useEffect(() => {
    if (online) send();
  }, [online, send]);
  useEffect(() => {
    if (waiting === 0) return undefined;
    const timer = setInterval(send, SEND_EVERY_MS);
    return () => clearInterval(timer);
  }, [waiting, send]);

  if (items.length === 0) return null;

  const remove = async (item) => {
    if (!window.confirm(i18n.t("pwa.outbox.confirmRemove"))) return;
    await removeFromOutbox(item.key);
    ["transactions", "accounts"].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
  };
  const retry = (item) => updateOutboxItem(item.key, { status: "pending", error: null }).then(send);

  return (
    <div className={styles.banner} data-tone={items.some((i) => i.status === "failed") ? "error" : "warning"}
      role="status" style={{ flexDirection: "column", alignItems: "stretch" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
        <p className={styles.text}>{i18n.t("pwa.outbox.waiting", { count: items.length })}</p>
        <span style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {online && waiting > 0 && (
            <button type="button" className={styles.action} style={buttonStyle} onClick={send} disabled={sending}>
              {i18n.t(sending ? "pwa.outbox.sending" : "pwa.outbox.sendNow")}
            </button>
          )}
          <button type="button" className={styles.action} style={quietStyle} aria-expanded={open}
            onClick={() => setOpen((o) => !o)}>
            {i18n.t(open ? "pwa.outbox.hide" : "pwa.outbox.show")}
          </button>
        </span>
      </div>
      {open && (
        <ul style={{ listStyle: "none", margin: "0.5rem 0 0", padding: 0, display: "grid", gap: "0.4rem" }}>
          {items.map((item) => {
            const { amount, currency } = itemSummary(item);
            return (
              <li key={item.key} style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                <span>
                  {i18n.t(`pwa.outbox.kinds.${item.kind}`)} · {formatAmount(amount, currency)}
                  {item.data?.description ? ` · ${item.data.description}` : ""}
                  {item.status === "failed" && (
                    <strong style={{ display: "block" }}>{i18n.t("pwa.outbox.refused", { reason: item.error ?? "" })}</strong>
                  )}
                </span>
                <span style={{ display: "flex", gap: "0.4rem" }}>
                  {item.status === "failed" && online && (
                    <button type="button" className={styles.action} style={quietStyle} onClick={() => retry(item)}>
                      {i18n.t("pwa.outbox.retry")}
                    </button>
                  )}
                  <button type="button" className={styles.action} style={quietStyle} onClick={() => remove(item)}>
                    {i18n.t("pwa.outbox.remove")}
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default OutboxPanel;
