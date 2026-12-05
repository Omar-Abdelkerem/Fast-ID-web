// settings.js: public site settings (announcement, support email/phone) and admin update.
// Used by PublicLayout and the admin Settings page.
import apiClient from "./client";

// The public answer is cached for 60 seconds. The admin form passes { fresh: true } so that it
// always shows what was last saved.
export function getSettings(options) {
  const params = options && options.fresh ? { _: Date.now() } : undefined;
  return apiClient.get("/settings", { params: params, skipGlobalErrors: true });
}

export function updateSettings(body) {
  return apiClient.patch("/admin/settings", body);
}
