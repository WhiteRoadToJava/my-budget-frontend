// Puts the outbox in front of axios: a new income, expense, transfer or sale gets an
// Idempotency-Key, and goes into the outbox instead of failing when there is no internet.
// The form then closes as if saved (status 202); the row shows as "waiting".
import { addToOutbox, echoOf, isNetworkFailure, makeItem, newKey, queueKindOf, withRecordedTime } from "./outbox";
import { showPending } from "./outboxOverlay";
import { cacheOwner } from "./offlineCache";

let queryClient = null;

// main.jsx gives the app's react-query client, to show the waiting rows at once
export const setOutboxQueryClient = (client) => {
  queryClient = client;
};

const parse = (data) => {
  if (typeof data !== "string") return data ?? {};
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

const queue = async (config, kind, key) => {
  const data = parse(config.data);
  if (data === null) return null;
  const item = makeItem({ kind, url: config.url, data: withRecordedTime(kind, data), key, user: cacheOwner() });
  await addToOutbox(item);
  showPending(queryClient, item);
  return { data: echoOf(kind, item.data, key), status: 202, statusText: "Queued", headers: {}, config, request: null };
};

export const outboxAdapter = (send) => async (config) => {
  const kind = queueKindOf(config.method, config.url);
  // not something that can wait, or the outbox itself sending a waiting row
  if (!kind || config.fromOutbox) return send(config);

  const key = config.headers?.get?.("Idempotency-Key") ?? newKey();
  config.headers?.set?.("Idempotency-Key", key);

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    const queued = await queue(config, kind, key);
    if (queued) return queued;
  }
  try {
    return await send(config);
  } catch (error) {
    // the line broke: the server may have saved it or not; the key decides when it is sent again
    if (isNetworkFailure(error)) {
      const queued = await queue(config, kind, key);
      if (queued) return queued;
    }
    throw error;
  }
};
