// Notifications on the phone (PWA phase 4): turning them on or off on this device.
import { getPushPublicKey, subscribePush, unsubscribePush } from "../../api/pushService";
import { isIos, isStandalone } from "./install";

// what this device can do:
// "unsupported" (old browser), "install-first" (iPhone: only the installed app gets them),
// "denied" (blocked in the browser's settings), "ready" (can be turned on)
export const pushSupport = ({
  win = typeof window !== "undefined" ? window : undefined,
  nav = typeof navigator !== "undefined" ? navigator : undefined,
} = {}) => {
  const supported = Boolean(win && nav && "serviceWorker" in nav && "PushManager" in win && "Notification" in win);
  if (!supported) return isIos(nav?.userAgent) && !isStandalone(win) ? "install-first" : "unsupported";
  if (win.Notification.permission === "denied") return "denied";
  return "ready";
};

// the server's key (base64url) as the browser wants it
export const keyToBytes = (base64url) => {
  const padding = "=".repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

const registration = () => navigator.serviceWorker.ready;

// the service worker that runs now, or null when none does (the dev server, a first visit
// before it is installed). navigator.serviceWorker.ready would wait for ever then.
const runningRegistration = async () => (await navigator.serviceWorker.getRegistration()) ?? null;

// logout waits at most this long for the push service and the server
const LOGOUT_PUSH_WAIT_MS = 3000;
// this device's subscription, or null
export const currentSubscription = async () => {
  if (pushSupport() === "unsupported" || pushSupport() === "install-first") return null;
  const reg = await runningRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
};
// asks the user, then gives this device to the server; true when it is on
export const enablePush = async () => {
  const publicKey = await getPushPublicKey();
  if (!publicKey) return false;
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return false;
  const reg = await registration();
  const subscription = (await reg.pushManager.getSubscription())
    ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(publicKey) }));
  await subscribePush(subscription.toJSON());
  return true;
};

// this device stops getting them (the server forgets it too)
export const disablePush = async () => {
  const subscription = await currentSubscription();
  if (!subscription) return;
  try {
    await unsubscribePush(subscription.endpoint);
  } finally {
    await subscription.unsubscribe();
  }
};

// on logout: the next person on this device must not get this user's notifications
// It never stops the logout: at most LOGOUT_PUSH_WAIT_MS, then the logout goes on.
export const disablePushQuietly = async (waitMs = LOGOUT_PUSH_WAIT_MS) => {
  let timer;
  try {
    await Promise.race([
      disablePush(),
      new Promise((resolve) => {
        timer = setTimeout(resolve, waitMs);
      }),
    ]);
  } catch {
    // no internet: the server forgets the device when the push service says it is gone
  } finally {
    clearTimeout(timer);
  }
};


// the account is deleted, and the server's side with it: only this browser is left
export const forgetPushHere = async () => {
  try {
    await (await currentSubscription())?.unsubscribe();
  } catch {
    // the push service forgets it later
  }
};
