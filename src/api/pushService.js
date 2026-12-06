import api from "./axios";

// notifications on the phone (Web Push)

// "" when push is not set up on the server
export const getPushPublicKey = async () => (await api.get("/user/push/public-key")).data?.publicKey ?? "";

export const subscribePush = (subscription) => api.post("/user/push/subscribe", subscription);

export const unsubscribePush = (endpoint) => api.post("/user/push/unsubscribe", { endpoint });
