// authMock.js: fake auth endpoints used when VITE_USE_MOCKS is true.
// Called by src/api/auth.js instead of sending real HTTP requests.
import { validateNationalId } from "../utils/nationalId";
import { normalizePhone } from "../utils/validators";
import { mockUsers } from "./fixtures";
import { db, getActiveMockUser, mockFail, mockOk, nextId, setActiveMockUser } from "./store";

export function mockGetMe(options) {
  const user = getActiveMockUser();
  if (!user) {
    return mockFail("UNAUTHENTICATED", 401, { skipGlobalErrors: options && options.skipGlobalErrors });
  }
  return mockOk(user);
}

export function mockLogin(identifier, password) {
  const cleanId = String(identifier || "").trim().toLowerCase();
  if (password === "wrong") {
    return mockFail("INVALID_CREDENTIALS", 401, { skipGlobalErrors: true });
  }
  let role = "CITIZEN";
  if (cleanId.startsWith("admin")) role = "ADMIN";
  if (cleanId.startsWith("agent")) role = "AGENT";
  const matched =
    db.users.find((item) => item.email.toLowerCase() === cleanId || item.nationalId === identifier) ||
    db.users.find((item) => item.id === mockUsers[role].id) ||
    mockUsers[role];
  if (!matched.isActive) {
    return mockFail("ACCOUNT_DISABLED", 403, { skipGlobalErrors: true });
  }
  setActiveMockUser(matched);
  return mockOk(matched);
}

export function mockRegister(body) {
  const lowerEmail = String(body.email || "").trim().toLowerCase();
  if (db.users.some((item) => item.email.toLowerCase() === lowerEmail)) {
    return mockFail("EMAIL_ALREADY_REGISTERED", 409, { field: "email", skipGlobalErrors: true });
  }
  if (db.users.some((item) => item.nationalId === body.nationalId)) {
    return mockFail("NATIONAL_ID_ALREADY_REGISTERED", 409, { field: "nationalId", skipGlobalErrors: true });
  }
  const parsed = validateNationalId(body.nationalId || "");
  const now = new Date().toISOString();
  const newUser = {
    id: nextId(),
    role: "CITIZEN",
    fullName: body.fullName.trim(),
    email: lowerEmail,
    phone: normalizePhone(body.phone || ""),
    preferredLanguage: body.preferredLanguage || "ar",
    nationalId: body.nationalId,
    birthDate: parsed.birthDate,
    gender: parsed.gender,
    governorate: null,
    isActive: true,
    mustChangePassword: false,
    createdAt: now,
    updatedAt: now,
  };
  db.users.push(newUser);
  setActiveMockUser(newUser);
  return mockOk(newUser);
}

export function mockUpdateProfile(body) {
  const user = getActiveMockUser();
  if (!user) return mockFail("UNAUTHENTICATED", 401);
  if (body.phone !== undefined) user.phone = normalizePhone(body.phone);
  if (body.preferredLanguage !== undefined) user.preferredLanguage = body.preferredLanguage;
  user.updatedAt = new Date().toISOString();
  return mockOk(user);
}

export function mockLogout() {
  setActiveMockUser(null);
  return mockOk({ loggedOut: true });
}

export function mockChangePassword(currentPassword, newPassword) {
  const user = getActiveMockUser();
  if (!user) return mockFail("UNAUTHENTICATED", 401);
  if (currentPassword === "wrong") {
    return mockFail("INVALID_CURRENT_PASSWORD", 401, { field: "currentPassword" });
  }
  if (currentPassword === newPassword) {
    return mockFail("PASSWORD_UNCHANGED", 400, { field: "newPassword" });
  }
  user.mustChangePassword = false;
  user.updatedAt = new Date().toISOString();
  return mockOk({ changed: true });
}

export function mockForgotPassword() {
  return mockOk({ sent: true });
}

export function mockResetPassword(token) {
  if (!token || token === "expired") {
    return mockFail("INVALID_RESET_TOKEN", 400);
  }
  return mockOk({ reset: true });
}
