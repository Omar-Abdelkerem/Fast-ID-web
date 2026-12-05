// adminStats.js: overview statistics for the admin dashboard.
// Used by the admin Dashboard page.
import apiClient from "./client";

export function getAdminStats() {
  return apiClient.get("/admin/stats");
}
