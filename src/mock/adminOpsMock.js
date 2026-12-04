// adminOpsMock.js: fake admin staff, citizens, audit logs, dashboard stats and settings endpoints.
// Called by src/api/adminPeople.js, auditLogs.js, adminStats.js and settings.js in mock mode.
import { maskNationalId } from "../utils/format";
import { normalizePhone } from "../utils/validators";
import { db, mockFail, mockOk, nextId, paginateItems } from "./store";

export function mockGetStaff(params) {
  let list = db.users.filter((item) => item.role !== "CITIZEN");
  if (params && params.role) list = list.filter((item) => item.role === params.role);
  if (params && (params.isActive === true || params.isActive === "true")) list = list.filter((item) => item.isActive);
  if (params && (params.isActive === false || params.isActive === "false")) list = list.filter((item) => !item.isActive);
  if (params && params.q) {
    const query = String(params.q).toLowerCase();
    list = list.filter((item) => item.fullName.toLowerCase().includes(query) || item.email.toLowerCase().includes(query));
  }
  return paginateItems(list, params);
}

export function mockCreateStaff(body) {
  const lowerEmail = String(body.email || "").trim().toLowerCase();
  if (db.users.some((item) => item.email.toLowerCase() === lowerEmail)) {
    return mockFail("EMAIL_ALREADY_REGISTERED", 409, { field: "email" });
  }
  const now = new Date().toISOString();
  const created = {
    id: nextId(),
    role: body.role,
    fullName: body.fullName.trim(),
    email: lowerEmail,
    phone: normalizePhone(body.phone || ""),
    preferredLanguage: "ar",
    nationalId: null,
    birthDate: null,
    gender: null,
    governorate: body.role === "AGENT" ? body.governorate : null,
    isActive: true,
    mustChangePassword: true,
    createdAt: now,
    updatedAt: now,
  };
  db.users.unshift(created);
  return mockOk(created);
}

export function mockUpdateStaff(id, body) {
  const found = db.users.find((item) => item.id === id && item.role !== "CITIZEN");
  if (!found) return mockFail("USER_NOT_FOUND", 404);
  if (body.fullName !== undefined) found.fullName = body.fullName.trim();
  if (body.phone !== undefined) found.phone = normalizePhone(body.phone);
  if (body.governorate !== undefined) found.governorate = body.governorate;
  if (body.isActive !== undefined) found.isActive = body.isActive;
  found.updatedAt = new Date().toISOString();
  return mockOk(found);
}

export function mockGetCitizens(params) {
  let list = db.users.filter((item) => item.role === "CITIZEN");
  if (params && (params.isActive === true || params.isActive === "true")) list = list.filter((item) => item.isActive);
  if (params && (params.isActive === false || params.isActive === "false")) list = list.filter((item) => !item.isActive);
  if (params && params.q) {
    const query = String(params.q).toLowerCase();
    list = list.filter((item) => item.fullName.toLowerCase().includes(query) || item.email.toLowerCase().includes(query));
  }
  const masked = list.map((item) => {
    const copy = { ...item, nationalIdMasked: maskNationalId(item.nationalId) };
    delete copy.nationalId;
    return copy;
  });
  return paginateItems(masked, params);
}

export function mockSetCitizenActive(id, isActive) {
  const found = db.users.find((item) => item.id === id && item.role === "CITIZEN");
  if (!found) return mockFail("USER_NOT_FOUND", 404);
  found.isActive = isActive;
  found.updatedAt = new Date().toISOString();
  return mockOk({ ...found, nationalIdMasked: maskNationalId(found.nationalId) });
}

export function mockGetAuditLogs(params) {
  let list = [...db.auditLogs];
  if (params && params.action) {
    const allowed = String(params.action).split(",");
    list = list.filter((item) => allowed.includes(item.action));
  }
  if (params && params.entityType) list = list.filter((item) => item.entityType === params.entityType);
  if (params && params.entityId) list = list.filter((item) => item.entityId === params.entityId);
  if (params && params.actorId) list = list.filter((item) => item.actor && item.actor.id === params.actorId);
  return paginateItems(list, params);
}

export function mockGetAdminStats() {
  const byStatus = { SUBMITTED: 0, UNDER_REVIEW: 0, APPROVED: 0, REJECTED: 0, OUT_FOR_DELIVERY: 0, DELIVERED: 0, CANCELLED: 0 };
  for (const app of db.applications) {
    if (app.status !== "DRAFT") byStatus[app.status] = (byStatus[app.status] || 0) + 1;
  }
  const deliveriesByStatus = { PENDING_ASSIGNMENT: 0, ASSIGNED: 0, OUT_FOR_DELIVERY: 0, DELIVERED: 0, FAILED_ATTEMPT: 0 };
  for (const delivery of db.deliveries) {
    deliveriesByStatus[delivery.status] = (deliveriesByStatus[delivery.status] || 0) + 1;
  }
  return mockOk({
    applicationsByStatus: byStatus,
    deliveriesByStatus: deliveriesByStatus,
    overdueApplications: db.applications.filter((item) => item.isOverdue).length,
    unassignedDeliveries: db.deliveries.filter((item) => !item.agent).length,
    averageDecisionHours30d: 18.5,
  });
}

export function mockUpdateSettings(body) {
  db.settings = { ...db.settings, ...body, updatedAt: new Date().toISOString() };
  return mockOk(db.settings);
}
