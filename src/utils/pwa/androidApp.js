// The Android app from Google Play is this same web app in a Trusted Web Activity (TWA).
// Google does not allow it to lead to another way of paying, so the app must know where it runs.

// the package name in Google Play: it can never change after the first upload
export const ANDROID_PACKAGE = "win.mybudget.app";
const KEY = "androidApp";

// Android gives the package that opened the page as the referrer (android-app://<package>/),
// and the start address of the Android app has ?source=android
export const openedByAndroidApp = ({ referrer = "", search = "" } = {}) =>
  referrer === `android-app://${ANDROID_PACKAGE}` ||
  referrer.startsWith(`android-app://${ANDROID_PACKAGE}/`) ||
  new URLSearchParams(search).get("source") === "android";

// Only the first page knows it, so it is kept for this tab. Not in localStorage: the Android app
// and Chrome share it, and the site in Chrome must keep its payment page.
export const detectAndroidApp = (win = typeof window !== "undefined" ? window : undefined) => {
  if (!win) return false;
  const opened = openedByAndroidApp({ referrer: win.document?.referrer, search: win.location?.search });
  try {
    if (opened) win.sessionStorage.setItem(KEY, "1");
    return opened || win.sessionStorage.getItem(KEY) === "1";
  } catch {
    return opened; // storage is blocked
  }
};

// read once, when the app starts, before the router changes the address
const androidApp = detectAndroidApp();
export const isAndroidApp = () => androidApp;