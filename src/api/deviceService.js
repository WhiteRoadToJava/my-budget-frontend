import api from "./axios";

// "My devices": the browsers the user trusted (with the email code)
// [{ id, name, createdAt, lastUsedAt, current }]
export const getDevices = async () => (await api.get("/auth/devices")).data;

// another device: its login ends and it needs a code again
export const signOutDevice = (id) => api.delete(`/auth/devices/${encodeURIComponent(id)}`);

// every device but this one
export const signOutOtherDevices = () => api.post("/auth/devices/sign-out-others");