// credentials.js: citizen digital credentials list and single-credential lookup.
// Used by the citizen Credentials page.
import apiClient from "./client";

export function getCredentials() {
  return apiClient.get("/credentials");
}

export function getCredential(id) {
  return apiClient.get("/credentials/" + id);
}
