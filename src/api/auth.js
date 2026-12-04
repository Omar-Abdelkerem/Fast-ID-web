// auth.js: all login, registration, profile and password endpoints.
// Used by AuthContext and by the auth and profile pages.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import {
  mockChangePassword,
  mockForgotPassword,
  mockGetMe,
  mockLogin,
  mockLogout,
  mockRegister,
  mockResetPassword,
  mockUpdateProfile,
} from "../mock/authMock";

export function getMe(options) {
  if (useMocks) return mockGetMe(options);
  return apiClient.get("/auth/me", options);
}

export function loginUser(identifier, password) {
  if (useMocks) return mockLogin(identifier, password);
  return apiClient.post("/auth/login", { identifier: identifier, password: password }, { skipGlobalErrors: true });
}

export function registerUser(body) {
  if (useMocks) return mockRegister(body);
  return apiClient.post("/auth/register", body, { skipGlobalErrors: true });
}

export function updateProfile(body) {
  if (useMocks) return mockUpdateProfile(body);
  return apiClient.patch("/auth/me", body);
}

export function logoutUser() {
  if (useMocks) return mockLogout();
  return apiClient.post("/auth/logout", {}, { skipGlobalErrors: true });
}

export function changePassword(currentPassword, newPassword) {
  if (useMocks) return mockChangePassword(currentPassword, newPassword);
  return apiClient.post("/auth/change-password", { currentPassword: currentPassword, newPassword: newPassword });
}

export function forgotPassword(email) {
  if (useMocks) return mockForgotPassword(email);
  return apiClient.post("/auth/forgot-password", { email: email });
}

export function resetPassword(token, newPassword) {
  if (useMocks) return mockResetPassword(token, newPassword);
  return apiClient.post("/auth/reset-password", { token: token, newPassword: newPassword });
}
