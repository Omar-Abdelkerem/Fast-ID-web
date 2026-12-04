// notificationsMock.js: fake notifications list, unread count and mark-read endpoints.
// Called by src/api/notifications.js in mock mode.
import { db, getActiveMockUser, mockFail, mockOk, paginateItems } from "./store";

function getMyNotifications() {
  const user = getActiveMockUser();
  if (!user) return [];
  return db.notifications
    .filter((item) => item.userId === user.id)
    .sort((first, second) => (second.createdAt > first.createdAt ? 1 : -1));
}

export function mockGetNotifications(params) {
  let list = getMyNotifications();
  if (params && (params.isRead === "true" || params.isRead === true)) {
    list = list.filter((item) => item.isRead);
  } else if (params && (params.isRead === "false" || params.isRead === false)) {
    list = list.filter((item) => !item.isRead);
  }
  return paginateItems(list, params);
}

export function mockGetUnreadCount() {
  const unread = getMyNotifications().filter((item) => !item.isRead).length;
  return mockOk({ count: unread });
}

export function mockMarkNotificationRead(id) {
  const found = db.notifications.find((item) => item.id === id);
  if (!found) return mockFail("NOTIFICATION_NOT_FOUND", 404);
  if (!found.isRead) {
    found.isRead = true;
    found.readAt = new Date().toISOString();
  }
  return mockOk(found);
}

export function mockMarkAllNotificationsRead() {
  const now = new Date().toISOString();
  let updatedCount = 0;
  for (const item of getMyNotifications()) {
    if (!item.isRead) {
      item.isRead = true;
      item.readAt = now;
      updatedCount = updatedCount + 1;
    }
  }
  return mockOk({ updated: updatedCount });
}
