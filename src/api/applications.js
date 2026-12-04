// applications.js: citizen application endpoints (list, detail, draft wizard, pay, submit, cancel, files).
// Used by Applications, ApplicationDetail and Apply pages.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import {
  mockCancelApplication,
  mockCreateDraft,
  mockDeleteAttachment,
  mockDeleteDraft,
  mockDownloadAttachment,
  mockGetApplication,
  mockGetApplications,
  mockPayApplication,
  mockSubmitApplication,
  mockUpdateDraft,
  mockUploadAttachment,
} from "../mock/applicationsMock";

export function getApplications(params) {
  if (useMocks) return mockGetApplications(params);
  return apiClient.get("/applications", { params: params });
}

export function getApplication(id) {
  if (useMocks) return mockGetApplication(id);
  return apiClient.get("/applications/" + id);
}

export function createDraftApplication(serviceId) {
  if (useMocks) return mockCreateDraft(serviceId);
  return apiClient.post("/applications", { serviceId: serviceId });
}

export function updateDraftApplication(id, payload) {
  if (useMocks) return mockUpdateDraft(id, payload);
  return apiClient.patch("/applications/" + id, payload);
}

export function deleteDraftApplication(id) {
  if (useMocks) return mockDeleteDraft(id);
  return apiClient.delete("/applications/" + id, { data: {} });
}

export function payApplicationMock(id) {
  if (useMocks) return mockPayApplication(id);
  return apiClient.post("/applications/" + id + "/payment/mock", {});
}

export function submitApplication(id) {
  if (useMocks) return mockSubmitApplication(id);
  return apiClient.post("/applications/" + id + "/submit", {});
}

export function cancelApplication(id, reason) {
  if (useMocks) return mockCancelApplication(id);
  return apiClient.post("/applications/" + id + "/cancel", reason ? { reason: reason } : {});
}

export function uploadAttachment(id, requirementKey, file, onProgress) {
  if (useMocks) return mockUploadAttachment(id, requirementKey, file, onProgress);
  const formData = new FormData();
  formData.append("requirementKey", requirementKey);
  formData.append("file", file);
  return apiClient.post("/applications/" + id + "/attachments", formData, {
    timeout: 120000,
    onUploadProgress: onProgress
      ? (event) => {
          if (event.total) {
            onProgress(Math.min(100, Math.round((event.loaded * 100) / event.total)));
          }
        }
      : undefined,
  });
}

export function downloadAttachment(id, attachmentId) {
  if (useMocks) return mockDownloadAttachment();
  return apiClient.get("/applications/" + id + "/attachments/" + attachmentId + "/file", {
    responseType: "blob",
  });
}

export function deleteAttachment(id, attachmentId) {
  if (useMocks) return mockDeleteAttachment(id, attachmentId);
  return apiClient.delete("/applications/" + id + "/attachments/" + attachmentId, { data: {} });
}
