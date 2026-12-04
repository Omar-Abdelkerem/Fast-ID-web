// notifications.js: notification list, unread count, mark read and SSE stream address.
// Used by NotificationBell and the Notifications page.
import apiClient, { getApiUrl } from "./client";
import { useMocks } from "../mock/store";
import {
  mockGetNotifications,
  mockGetUnreadCount,
  mockMarkAllNotificationsRead,
  mockMarkNotificationRead,
} from "../mock/notificationsMock";

export function getNotifications(params) {
  if (useMocks) return mockGetNotifications(params);
  return apiClient.get("/notifications", { params: params });
}

export function getUnreadCount() {
  if (useMocks) return mockGetUnreadCount();
  return apiClient.get("/notifications/unread-count");
}

export function markNotificationRead(id) {
  if (useMocks) return mockMarkNotificationRead(id);
  return apiClient.post("/notifications/" + id + "/read", {});
}

export function markAllNotificationsRead() {
  if (useMocks) return mockMarkAllNotificationsRead();
  return apiClient.post("/notifications/read-all", {});
}

export function getNotificationsStreamUrl() {
  return getApiUrl("/notifications/stream");
}
