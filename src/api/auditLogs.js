// auditLogs.js: read-only list of system audit logs for admins.
// Used by the admin AuditLogs page.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import { mockGetAuditLogs } from "../mock/adminOpsMock";

export function getAuditLogs(params) {
  if (useMocks) return mockGetAuditLogs(params);
  return apiClient.get("/admin/audit-logs", { params: params });
}
