// services.js: public catalog of published government services.
// Used by Landing, Services, ServiceDetail, Applications and Apply pages.
import apiClient from "./client";

export function getServices(category) {
  const params = category ? { category: category } : undefined;
  return apiClient.get("/services", { params: params });
}

export function getService(id) {
  return apiClient.get("/services/" + id);
}
