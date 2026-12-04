import api from "./axios";

// The signed-in user's notifications (newest first)

export const getNotifications = async (limit = 20) => {
  const response = await api.get("/user/notifications", { params: { limit } });
  return response.data;
};

export const getUnreadCount = async () => {
  const response = await api.get("/user/notifications/unread-count");
  return response.data?.count ?? 0;
};

export const markNotificationRead = (id) => api.post(`/user/notifications/${id}/read`);

export const markAllNotificationsRead = () => api.post("/user/notifications/read-all");

export const deleteNotification = (id) => api.delete(`/user/notifications/${id}`);