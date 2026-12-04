// services.js: public catalog of published government services.
// Used by Landing, Services, ServiceDetail, Applications and Apply pages.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import { mockGetService, mockGetServices } from "../mock/catalogMock";

export function getServices(category) {
  if (useMocks) return mockGetServices(category);
  const params = category ? { category: category } : undefined;
  return apiClient.get("/services", { params: params });
}

export function getService(id) {
  if (useMocks) return mockGetService(id);
  return apiClient.get("/services/" + id);
}
