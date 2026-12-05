// auth.js: all login, registration, profile and password endpoints.
// Used by AuthContext and by the auth and profile pages.
import apiClient from "./client";

export function getMe(options) {
  return apiClient.get("/auth/me", options);
}

export function loginUser(identifier, password) {
  return apiClient.post("/auth/login", { identifier: identifier, password: password }, { skipGlobalErrors: true });
}

export function registerUser(body) {
  return apiClient.post("/auth/register", body, { skipGlobalErrors: true });
}

export function updateProfile(body) {
  return apiClient.patch("/auth/me", body);
}

export function logoutUser() {
  return apiClient.post("/auth/logout", {}, { skipGlobalErrors: true });
}

export function changePassword(currentPassword, newPassword) {
  return apiClient.post("/auth/change-password", { currentPassword: currentPassword, newPassword: newPassword });
}

export function forgotPassword(email) {
  return apiClient.post("/auth/forgot-password", { email: email });
}

export function resetPassword(token, newPassword) {
  return apiClient.post("/auth/reset-password", { token: token, newPassword: newPassword });
}
