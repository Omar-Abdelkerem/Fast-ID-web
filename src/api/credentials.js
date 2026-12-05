// credentials.js: fetches the citizen's digital credentials.
import apiClient from "./client";

export function getCredentials() {
  return apiClient.get("/credentials");
}
