// Sends the waiting rows of the signed-in user, oldest first, one at a time.
import api from "../../api/axios";
import { afterSend, itemsOf, loadOutbox, removeFromOutbox, updateOutboxItem } from "./outbox";

let running = false;

// the server's reason, for a refused row
const reasonOf = (error) => {
  const data = error?.response?.data;
  if (typeof data === "string") return data.slice(0, 200);
  return data?.message ?? data?.error ?? data?.code ?? `HTTP ${error?.response?.status ?? ""}`.trim();
};

// returns how many were saved; refreshes the data when any was
export const flushOutbox = async ({ user, queryClient }) => {
  if (running || !user) return 0;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return 0;
  running = true;
  let saved = 0;
  try {
    const items = itemsOf(await loadOutbox(), user).filter((i) => i.status === "pending");
    for (const item of items) {
      let status;
      let error = null;
      try {
        const response = await api.request({
          method: "post",
          url: item.url,
          data: item.data,
          headers: { "Idempotency-Key": item.key },
          fromOutbox: true,
        });
        status = response.status;
      } catch (e) {
        error = e;
        status = e?.response?.status;
      }
      const step = afterSend(status);
      if (step === "done") {
        await removeFromOutbox(item.key);
        saved += 1;
      } else if (step === "failed") {
        await updateOutboxItem(item.key, { status: "failed", error: reasonOf(error) });
      } else {
        break;
      }
    }
  } finally {
    running = false;
  }
  if (saved > 0 && queryClient) {
    ["transactions", "accounts", "projects", "sales", "debts"].forEach((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }));
  }
  return saved;
};
