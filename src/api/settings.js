// settings.js: public site settings (announcement, support email/phone) and admin update.
// Used by PublicLayout and the admin Settings page.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import { mockGetSettings } from "../mock/catalogMock";
import { mockUpdateSettings } from "../mock/adminOpsMock";

export function getSettings() {
  if (useMocks) return mockGetSettings();
  return apiClient.get("/settings", { skipGlobalErrors: true });
}

export function updateSettings(body) {
  if (useMocks) return mockUpdateSettings(body);
  return apiClient.patch("/admin/settings", body);
}
