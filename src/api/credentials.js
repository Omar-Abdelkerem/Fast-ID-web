// credentials.js: citizen digital credentials list and single-credential lookup.
// Used by the citizen Credentials page.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import { mockGetCredential, mockGetCredentials } from "../mock/applicationsMock";

export function getCredentials() {
  if (useMocks) return mockGetCredentials();
  return apiClient.get("/credentials");
}

export function getCredential(id) {
  if (useMocks) return mockGetCredential(id);
  return apiClient.get("/credentials/" + id);
}
