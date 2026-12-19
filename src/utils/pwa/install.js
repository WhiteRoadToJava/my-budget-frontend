// "Install the app": Android and desktop Chrome/Edge give an install prompt
// (beforeinstallprompt); iPhone Safari has none, the user adds it from the Share menu.

// set when the browser says the app was installed (the quick start card ticks its step)
export const INSTALLED_KEY = "appInstalled";

let deferred = null;
const listeners = new Set();
const tell = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  // the event comes early, before React: keep it for the button
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    tell();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    try {
      localStorage.setItem(INSTALLED_KEY, "1");
    } catch {
      // private mode: the quick start just keeps the step open
    }
    tell();
  });
}

export const subscribeInstall = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const canPromptInstall = () => deferred !== null;

// shows the browser's install question; true when the user accepted
export const promptInstall = async () => {
  if (!deferred) return false;
  const event = deferred;
  deferred = null;
  tell();
  event.prompt();
  const choice = await event.userChoice;
  return choice?.outcome === "accepted";
};

export const isIos = (userAgent = "") => /iphone|ipad|ipod/i.test(userAgent);

// already opened as an installed app
export const isStandalone = (win = typeof window !== "undefined" ? window : undefined) =>
  Boolean(win?.matchMedia?.("(display-mode: standalone)")?.matches || win?.navigator?.standalone);

export const DISMISS_KEY = "installDismissed";

// what the install banner shows: "prompt" (a button), "ios" (how to add it), or null
export const installBannerFor = ({ canPrompt, ios, standalone, dismissed }) => {
  if (standalone || dismissed) return null;
  if (canPrompt) return "prompt";
  if (ios) return "ios";
  return null;
};

// Facebook's, Instagram's and Messenger's own browsers cannot install a web app
export const isInAppBrowser = (userAgent = "") => /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\//i.test(userAgent);

// what the "Download the app" box shows (guide and landing pages):
// "installed", "inapp" (open in Chrome/Safari), "prompt" (a button), "ios" (Share steps), or "manual" (browser menu)
export const installState = ({ canPrompt, ios, standalone, inApp }) => {
  if (standalone) return "installed";
  if (inApp) return "inapp";
  if (canPrompt) return "prompt";
  if (ios) return "ios";
  return "manual";
};
