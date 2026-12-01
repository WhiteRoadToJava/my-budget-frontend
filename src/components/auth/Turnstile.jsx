import { useEffect, useRef } from "react";
import styles from "../../styles/auth/turnstile.module.scss";
import { TURNSTILE_SITE_KEY } from "../../utils/auth/turnstile.js";

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading = null;

// Cloudflare's script, loaded once, only on the pages that show the check
const loadScript = () => {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT;
      script.async = true;
      script.onload = () => resolve(window.turnstile);
      script.onerror = () => {
        loading = null;
        reject(new Error("Turnstile could not be loaded"));
      };
      document.head.appendChild(script);
    });
  }
  return loading;
};

// Cloudflare's "are you a person" check. Calls onToken with the token, or with "" when the
// token expires or the check fails. A token works once: change `round` after each sent form.
export default function Turnstile({ onToken, round = 0 }) {
  const box = useRef(null);
  const onTokenRef = useRef(onToken);

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return undefined;
    let widgetId;
    let gone = false;
    const send = (token) => onTokenRef.current?.(token);

    loadScript()
      .then((turnstile) => {
        if (gone || !box.current) return;
        widgetId = turnstile.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "auto",
          callback: send,
          "expired-callback": () => send(""),
          "error-callback": () => send(""),
        });
      })
      .catch(() => send(""));

    return () => {
      gone = true;
      if (widgetId !== undefined) window.turnstile?.remove(widgetId);
      send("");
    };
  }, [round]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={box} className={styles.box} />;
}