// store.js: the in-memory fake database and helpers used when VITE_USE_MOCKS is true.
// In normal production builds (vite build), useMocks is false and Vite removes src/mock/*.
import { notifyGlobalError } from "../api/client";
import { mockSettings, mockUsers, otherAgents } from "./fixtures";
import { createInitialAdminServices, mockServices } from "./servicesData";
import {
  createSeedApplications,
  createSeedAuditLogs,
  createSeedCredentials,
  createSeedDeliveries,
  createSeedNotifications,
} from "./seedData";

export const useMocks =
  (import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === "true") ||
  import.meta.env.MODE === "demo";

let idCounter = 1000;
export function nextId() {
  idCounter = idCounter + 1;
  return "mock-" + idCounter;
}

export const db = useMocks
  ? {
      users: [
        structuredClone(mockUsers.CITIZEN),
        structuredClone(mockUsers.ADMIN),
        structuredClone(mockUsers.AGENT),
        ...otherAgents.map((agent) => structuredClone(agent)),
      ],
      services: structuredClone(mockServices),
      adminServices: createInitialAdminServices(),
      applications: createSeedApplications(),
      credentials: createSeedCredentials(),
      deliveries: createSeedDeliveries(),
      notifications: createSeedNotifications(),
      auditLogs: createSeedAuditLogs(),
      settings: structuredClone(mockSettings),
    }
  : null;

const validRoles = ["CITIZEN", "ADMIN", "AGENT"];
let currentMockUser = undefined;

export function getActiveMockUser() {
  if (currentMockUser === undefined) {
    const savedRole = localStorage.getItem("mockRole");
    if (savedRole && validRoles.includes(savedRole)) {
      currentMockUser = db.users.find((item) => item.id === mockUsers[savedRole].id) || mockUsers[savedRole];
    } else {
      currentMockUser = null;
    }
  }
  return currentMockUser;
}

export function setActiveMockUser(user) {
  currentMockUser = user || null;
  if (user && validRoles.includes(user.role)) {
    localStorage.setItem("mockRole", user.role);
  } else {
    localStorage.removeItem("mockRole");
  }
}

export function setMockRole(role) {
  if (!role || !validRoles.includes(role)) {
    setActiveMockUser(null);
    return null;
  }
  const found = db.users.find((item) => item.id === mockUsers[role].id) || mockUsers[role];
  setActiveMockUser(found);
  return found;
}

export function mockOk(data, meta) {
  if (meta !== undefined) {
    return Promise.resolve({ success: true, data: structuredClone(data), meta: meta });
  }
  return Promise.resolve({ success: true, data: structuredClone(data) });
}

export function mockFail(code, status, extra) {
  const simpleError = {
    code: code,
    field: extra ? extra.field : undefined,
    details: extra ? extra.details : undefined,
    status: status || 400,
    retryAfter: extra && extra.retryAfter ? extra.retryAfter : 0,
  };
  if (!extra || !extra.skipGlobalErrors) {
    notifyGlobalError(simpleError);
  }
  return Promise.reject(simpleError);
}

export function paginateItems(items, params) {
  const page = Math.max(1, Number((params && params.page) || 1));
  const pageSize = Math.min(100, Math.max(1, Number((params && params.pageSize) || 20)));
  const total = items.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);
  return mockOk(pageItems, { page: page, pageSize: pageSize, total: total, totalPages: totalPages });
}
