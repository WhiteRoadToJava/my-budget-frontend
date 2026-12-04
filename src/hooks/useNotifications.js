import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteNotification, getNotifications, getUnreadCount, markAllNotificationsRead, markNotificationRead,
} from "../api/notificationService";
import { UNREAD_POLL_MS } from "../utils/notifications/notifications";

// the number on the bell: asked every minute and when the tab gets focus again
export const useUnreadCount = () => {
  const { data } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: getUnreadCount,
    refetchInterval: UNREAD_POLL_MS,
    refetchOnWindowFocus: true,
  });
  return data ?? 0;
};

// the list; enabled = false keeps it quiet until the bell is opened
export const useNotificationList = (limit, enabled = true) => {
  const query = useQuery({
    queryKey: ["notifications", "list", limit],
    queryFn: () => getNotifications(limit),
    enabled,
    staleTime: 0,
  });
  return { items: Array.isArray(query.data) ? query.data : [], isLoading: query.isLoading, isError: query.isError };
};

// read, read all and delete; each one refreshes the list and the count
export const useNotificationActions = () => {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });
  const read = useMutation({ mutationFn: markNotificationRead, onSuccess: refresh });
  const readAll = useMutation({ mutationFn: markAllNotificationsRead, onSuccess: refresh });
  const remove = useMutation({ mutationFn: deleteNotification, onSuccess: refresh });
  return { read: read.mutate, readAll: readAll.mutate, remove: remove.mutate };
};