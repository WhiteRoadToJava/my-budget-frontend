// Reading without internet (PWA, phase 2): the react-query cache (accounts, transactions,
// categories, debts, projects...) is saved on the device in IndexedDB and comes back when
// the app opens, so the last loaded data shows offline. It belongs to one user:
// another user's login or a logout removes it.
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { del, get, set } from "idb-keyval";

export const CACHE_KEY = "mybudget-cache";

// data older than this is not shown offline (and not kept)
export const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

// the admin's pages are not kept on the device
const NOT_KEPT = new Set(["admin"]);

export const persister = createAsyncStoragePersister({
  storage: {
    getItem: (key) => get(key),
    setItem: (key, value) => set(key, value),
    removeItem: (key) => del(key),
  },
  key: CACHE_KEY,
  // at most one write every 2 seconds, not one per query
  throttleTime: 2000,
});

// only loaded data, and not the admin's
export const shouldKeep = (query) =>
  query.state.status === "success" && !NOT_KEPT.has(query.queryKey?.[0]);

// whose data is in the cache: the remembered user of the last login
export const cacheOwner = (storage = localStorage) => {
  try {
    return JSON.parse(storage.getItem("authUser"))?.username ?? "";
  } catch {
    return "";
  }
};

// a new login by someone else: the data on the device is not theirs
export const isOtherUser = (previous, next) => Boolean(previous) && previous !== next;

// never stops a logout or a login (IndexedDB can be missing in a private window)
export const clearOfflineCache = async () => {
  try {
    await persister.removeClient();
  } catch {
    // nothing saved, nothing to remove
  }
};

// when the newest data on the screen was loaded (ms), or null
export const lastUpdatedOf = (queries = []) => {
  const times = queries.map((q) => q.state?.dataUpdatedAt ?? 0).filter((t) => t > 0);
  return times.length ? Math.max(...times) : null;
};

// "today 14:05" / "yesterday 09:30" / "3 Dec 14:05" for the offline banner
export const lastUpdatedParts = (time, now = new Date()) => {
  if (!time) return null;
  const at = new Date(time);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = at.getTime() >= startOfToday ? "today"
    : at.getTime() >= startOfToday - 24 * 60 * 60 * 1000 ? "yesterday" : "date";
  return { day, at };
};
