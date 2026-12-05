// reference.js: public reference data (the 27 Egyptian governorates and server health).
// Used by delivery forms, staff forms and filter dropdowns.
import apiClient from "./client";

export function getGovernorates() {
  return apiClient.get("/reference/governorates");
}

export function getHealth() {
  return apiClient.get("/health");
}
