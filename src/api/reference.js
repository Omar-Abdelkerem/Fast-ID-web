// reference.js: public reference data (the 27 Egyptian governorates and server health).
// Used by delivery forms, staff forms and filter dropdowns.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import { mockGetGovernorates, mockGetHealth } from "../mock/catalogMock";

export function getGovernorates() {
  if (useMocks) return mockGetGovernorates();
  return apiClient.get("/reference/governorates");
}

export function getHealth() {
  if (useMocks) return mockGetHealth();
  return apiClient.get("/health");
}
