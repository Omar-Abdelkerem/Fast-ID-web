// adminServices.js: admin services list, draft editor, publish/unpublish and versions.
// Used by admin ServicesList, ServiceEditor and ReviewDetail pages.
import apiClient from "./client";

export function getAdminServices() {
  return apiClient.get("/admin/services");
}

export function getAdminService(id) {
  return apiClient.get("/admin/services/" + id);
}

export function getAdminServiceVersion(id, version) {
  return apiClient.get("/admin/services/" + id + "/versions/" + version);
}

export function createAdminService(body) {
  return apiClient.post("/admin/services", body);
}

export function updateAdminService(id, body) {
  return apiClient.patch("/admin/services/" + id, body);
}

export function publishAdminService(id) {
  return apiClient.post("/admin/services/" + id + "/publish", {});
}

export function unpublishAdminService(id) {
  return apiClient.post("/admin/services/" + id + "/unpublish", {});
}

export function deleteAdminService(id) {
  return apiClient.delete("/admin/services/" + id, { data: {} });
}
