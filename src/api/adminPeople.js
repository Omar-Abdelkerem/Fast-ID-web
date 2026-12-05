// adminPeople.js: admin staff accounts (ADMIN/AGENT) and citizens directory.
// Used by admin Staff, Citizens and Deliveries pages.
import apiClient from "./client";

export function getStaff(params) {
  return apiClient.get("/admin/staff", { params: params });
}

export function createStaff(body) {
  return apiClient.post("/admin/staff", body);
}

export function updateStaff(id, body) {
  return apiClient.patch("/admin/staff/" + id, body);
}

export function getCitizens(params) {
  return apiClient.get("/admin/citizens", { params: params });
}

export function setCitizenActive(id, isActive) {
  return apiClient.patch("/admin/citizens/" + id, { isActive: isActive });
}
