// adminPeople.js: admin staff accounts (ADMIN/AGENT) and citizens directory.
// Used by admin Staff, Citizens and Deliveries pages.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import {
  mockCreateStaff,
  mockGetCitizens,
  mockGetStaff,
  mockSetCitizenActive,
  mockUpdateStaff,
} from "../mock/adminOpsMock";

export function getStaff(params) {
  if (useMocks) return mockGetStaff(params);
  return apiClient.get("/admin/staff", { params: params });
}

export function createStaff(body) {
  if (useMocks) return mockCreateStaff(body);
  return apiClient.post("/admin/staff", body);
}

export function updateStaff(id, body) {
  if (useMocks) return mockUpdateStaff(id, body);
  return apiClient.patch("/admin/staff/" + id, body);
}

export function getCitizens(params) {
  if (useMocks) return mockGetCitizens(params);
  return apiClient.get("/admin/citizens", { params: params });
}

export function setCitizenActive(id, isActive) {
  if (useMocks) return mockSetCitizenActive(id, isActive);
  return apiClient.patch("/admin/citizens/" + id, { isActive: isActive });
}
