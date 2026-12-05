// adminApplications.js: admin review queue, CSV export, approve/reject and credential revoke.
// Used by admin ReviewQueue and ReviewDetail pages.
import apiClient from "./client";

export function getAdminApplications(params) {
  return apiClient.get("/admin/applications", { params: params });
}

export function exportAdminApplications(params) {
  return apiClient.get("/admin/applications/export", { params: params, responseType: "blob" });
}

export function getAdminApplication(id) {
  return apiClient.get("/admin/applications/" + id);
}

export function startApplicationReview(id) {
  return apiClient.post("/admin/applications/" + id + "/start-review", {});
}

export function approveApplication(id, note) {
  return apiClient.post("/admin/applications/" + id + "/approve", note ? { note: note } : {});
}

export function rejectApplication(id, reasonCode, reason) {
  return apiClient.post("/admin/applications/" + id + "/reject", { reasonCode: reasonCode, reason: reason });
}

export function revokeCredential(credentialId, reason) {
  return apiClient.post("/admin/credentials/" + credentialId + "/revoke", { reason: reason });
}
