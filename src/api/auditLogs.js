// auditLogs.js: read-only list of system audit logs for admins.
// Used by the admin AuditLogs page.
import apiClient from "./client";

export function getAuditLogs(params) {
  return apiClient.get("/admin/audit-logs", { params: params });
}
