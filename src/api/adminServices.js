// adminServices.js: admin services list, draft editor, publish/unpublish and versions.
// Used by admin ServicesList, ServiceEditor and ReviewDetail pages.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import {
  mockCreateAdminService,
  mockDeleteAdminService,
  mockGetAdminService,
  mockGetAdminServices,
  mockGetAdminServiceVersion,
  mockPublishAdminService,
  mockUnpublishAdminService,
  mockUpdateAdminService,
} from "../mock/adminServicesMock";

export function getAdminServices() {
  if (useMocks) return mockGetAdminServices();
  return apiClient.get("/admin/services");
}

export function getAdminService(id) {
  if (useMocks) return mockGetAdminService(id);
  return apiClient.get("/admin/services/" + id);
}

export function getAdminServiceVersion(id, version) {
  if (useMocks) return mockGetAdminServiceVersion(id, version);
  return apiClient.get("/admin/services/" + id + "/versions/" + version);
}

export function createAdminService(body) {
  if (useMocks) return mockCreateAdminService(body);
  return apiClient.post("/admin/services", body);
}

export function updateAdminService(id, body) {
  if (useMocks) return mockUpdateAdminService(id, body);
  return apiClient.patch("/admin/services/" + id, body);
}

export function publishAdminService(id) {
  if (useMocks) return mockPublishAdminService(id);
  return apiClient.post("/admin/services/" + id + "/publish", {});
}

export function unpublishAdminService(id) {
  if (useMocks) return mockUnpublishAdminService(id);
  return apiClient.post("/admin/services/" + id + "/unpublish", {});
}

export function deleteAdminService(id) {
  if (useMocks) return mockDeleteAdminService(id);
  return apiClient.delete("/admin/services/" + id, { data: {} });
}
