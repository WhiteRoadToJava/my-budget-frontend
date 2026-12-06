import { useSyncExternalStore } from "react";

const subscribe = (callback) => {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
};

// true while the device has a connection (the browser's view: a weak line can still fail)
export const useOnline = () =>
  useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
