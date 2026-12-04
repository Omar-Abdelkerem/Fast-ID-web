// adminStats.js: overview statistics for the admin dashboard.
// Used by the admin Dashboard page.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import { mockGetAdminStats } from "../mock/adminOpsMock";

export function getAdminStats() {
  if (useMocks) return mockGetAdminStats();
  return apiClient.get("/admin/stats");
}
