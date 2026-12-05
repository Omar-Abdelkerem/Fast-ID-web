// notifications.js: notification list, unread count, mark read and SSE stream address.
// Used by NotificationBell and the Notifications page.
import apiClient, { getApiUrl } from "./client";

export function getNotifications(params) {
  return apiClient.get("/notifications", { params: params });
}

export function getUnreadCount() {
  return apiClient.get("/notifications/unread-count");
}

export function markNotificationRead(id) {
  return apiClient.post("/notifications/" + id + "/read", {});
}

export function markAllNotificationsRead() {
  return apiClient.post("/notifications/read-all", {});
}

export function getNotificationsStreamUrl() {
  return getApiUrl("/notifications/stream");
}
