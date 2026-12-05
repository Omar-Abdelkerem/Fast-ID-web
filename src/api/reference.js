// reference.js: fetches the 27 Egyptian governorates.
import apiClient from "./client";

export function getGovernorates() {
  return apiClient.get("/reference/governorates");
}
