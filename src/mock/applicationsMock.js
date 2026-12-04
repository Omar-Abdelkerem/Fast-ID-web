// applicationsMock.js: fake citizen applications, draft wizard, attachments and credentials endpoints.
// Called by src/api/applications.js and src/api/credentials.js in mock mode.
import { db, getActiveMockUser, mockFail, mockOk, nextId, paginateItems } from "./store";

let appCounter = 200;

export function mockGetApplications(params) {
  let list = [...db.applications];
  if (params && params.status) {
    const allowed = String(params.status).split(",");
    list = list.filter((item) => allowed.includes(item.status));
  }
  if (params && params.serviceId) {
    list = list.filter((item) => item.service.id === params.serviceId);
  }
  const sort = (params && params.sort) || "-createdAt";
  const field = sort.startsWith("-") ? sort.slice(1) : sort;
  const dir = sort.startsWith("-") ? -1 : 1;
  list.sort((first, second) => (first[field] > second[field] ? dir : -dir));
  return paginateItems(list, params);
}

export function mockGetApplication(id) {
  const application = db.applications.find((item) => item.id === id);
  if (!application) return mockFail("APPLICATION_NOT_FOUND", 404);
  return mockOk(application);
}

export function mockCreateDraft(serviceId) {
  const service = db.services.find((item) => item.id === serviceId);
  if (!service) return mockFail("SERVICE_NOT_FOUND", 404);
  const now = new Date().toISOString();
  appCounter = appCounter + 1;
  const draft = {
    id: nextId(),
    applicationNumber: "APP-2026-000" + appCounter,
    status: "DRAFT",
    service: { id: service.id, name: service.name, category: service.category, version: service.version },
    serviceVersion: service.version,
    citizen: getActiveMockUser(),
    data: {},
    statusHistory: [],
    attachments: [],
    deliveryAddress: null,
    payment: { status: service.fee.amount === 0 ? "NOT_REQUIRED" : "UNPAID", amount: service.fee, paidAt: null },
    submittedAt: null,
    dueAt: null,
    isOverdue: false,
    decision: null,
    credential: null,
    delivery: null,
    createdAt: now,
    updatedAt: now,
  };
  db.applications.unshift(draft);
  return mockOk(draft);
}

export function mockUpdateDraft(id, payload) {
  const application = db.applications.find((item) => item.id === id);
  if (!application) return mockFail("APPLICATION_NOT_FOUND", 404);
  if (payload.data !== undefined) application.data = { ...application.data, ...payload.data };
  if (payload.deliveryAddress !== undefined) application.deliveryAddress = { ...(application.deliveryAddress || {}), ...payload.deliveryAddress };
  application.updatedAt = new Date().toISOString();
  return mockOk(application);
}

export function mockDeleteDraft(id) {
  const index = db.applications.findIndex((item) => item.id === id && item.status === "DRAFT");
  if (index === -1) return mockFail("APPLICATION_NOT_FOUND", 404);
  db.applications.splice(index, 1);
  return mockOk({ deleted: true });
}

export function mockPayApplication(id) {
  const application = db.applications.find((item) => item.id === id);
  if (!application) return mockFail("APPLICATION_NOT_FOUND", 404);
  application.payment.status = "PAID";
  application.payment.paidAt = new Date().toISOString();
  application.updatedAt = new Date().toISOString();
  return mockOk(application);
}

export function mockSubmitApplication(id) {
  const application = db.applications.find((item) => item.id === id);
  if (!application) return mockFail("APPLICATION_NOT_FOUND", 404);
  const now = new Date().toISOString();
  application.status = "SUBMITTED";
  application.submittedAt = now;
  application.dueAt = new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString();
  application.updatedAt = now;
  return mockOk(application);
}

export function mockCancelApplication(id) {
  const application = db.applications.find((item) => item.id === id);
  if (!application) return mockFail("APPLICATION_NOT_FOUND", 404);
  application.status = "CANCELLED";
  application.updatedAt = new Date().toISOString();
  return mockOk(application);
}

export function mockUploadAttachment(id, requirementKey, file, onProgress) {
  const application = db.applications.find((item) => item.id === id);
  if (!application) return mockFail("APPLICATION_NOT_FOUND", 404);
  if (onProgress) onProgress(100);
  const item = {
    id: nextId(),
    requirementKey: requirementKey,
    originalName: file ? file.name : "document.pdf",
    mimeType: file ? file.type : "application/pdf",
    sizeBytes: file ? file.size : 10240,
    uploadedAt: new Date().toISOString(),
  };
  application.attachments = application.attachments.filter((att) => att.requirementKey !== requirementKey);
  application.attachments.push(item);
  return mockOk(item);
}

export function mockDeleteAttachment(id, attachmentId) {
  const application = db.applications.find((item) => item.id === id);
  if (!application) return mockFail("APPLICATION_NOT_FOUND", 404);
  application.attachments = application.attachments.filter((att) => att.id !== attachmentId);
  return mockOk({ deleted: true });
}

export function mockDownloadAttachment() {
  const blob = new Blob(["Fast ID demo attachment preview"], { type: "text/plain" });
  return Promise.resolve({
    data: blob,
    headers: { "content-disposition": 'attachment; filename="document.txt"' },
  });
}

export function mockGetCredentials() {
  const sorted = [...db.credentials].sort((a, b) => (b.issuedAt > a.issuedAt ? 1 : -1));
  return mockOk(sorted);
}

export function mockGetCredential(id) {
  const found = db.credentials.find((item) => item.id === id);
  if (!found) return mockFail("CREDENTIAL_NOT_FOUND", 404);
  return mockOk(found);
}
