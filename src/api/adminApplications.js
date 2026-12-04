// adminApplications.js: admin review queue, CSV export, approve/reject and credential revoke.
// Used by admin ReviewQueue and ReviewDetail pages.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import {
  mockApproveApplication,
  mockExportAdminApplications,
  mockGetAdminApplication,
  mockGetAdminApplications,
  mockRejectApplication,
  mockRevokeCredential,
  mockStartReview,
} from "../mock/adminReviewMock";

export function getAdminApplications(params) {
  if (useMocks) return mockGetAdminApplications(params);
  return apiClient.get("/admin/applications", { params: params });
}

export function exportAdminApplications(params) {
  if (useMocks) return mockExportAdminApplications(params);
  return apiClient.get("/admin/applications/export", { params: params, responseType: "blob" });
}

export function getAdminApplication(id) {
  if (useMocks) return mockGetAdminApplication(id);
  return apiClient.get("/admin/applications/" + id);
}

export function startApplicationReview(id) {
  if (useMocks) return mockStartReview(id);
  return apiClient.post("/admin/applications/" + id + "/start-review", {});
}

export function approveApplication(id, note) {
  if (useMocks) return mockApproveApplication(id, note);
  return apiClient.post("/admin/applications/" + id + "/approve", note ? { note: note } : {});
}

export function rejectApplication(id, reasonCode, reason) {
  if (useMocks) return mockRejectApplication(id, reasonCode, reason);
  return apiClient.post("/admin/applications/" + id + "/reject", { reasonCode: reasonCode, reason: reason });
}

export function revokeCredential(credentialId, reason) {
  if (useMocks) return mockRevokeCredential(credentialId);
  return apiClient.post("/admin/credentials/" + credentialId + "/revoke", { reason: reason });
}
