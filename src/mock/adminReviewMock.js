// adminReviewMock.js: fake admin review queue, CSV export, approve/reject and credential revoke endpoints.
// Called by src/api/adminApplications.js in mock mode.
import { maskNationalId } from "../utils/format";
import { db, mockFail, mockOk, nextId, paginateItems } from "./store";

function filterApplications(params) {
  let list = db.applications.filter((item) => item.status !== "DRAFT");
  if (!params) return list;
  if (params.status) {
    const allowed = String(params.status).split(",");
    list = list.filter((item) => allowed.includes(item.status));
  }
  if (params.serviceId) list = list.filter((item) => item.service.id === params.serviceId);
  if (params.governorate) list = list.filter((item) => item.deliveryAddress && item.deliveryAddress.governorate === params.governorate);
  if (params.overdue === true || params.overdue === "true") list = list.filter((item) => item.isOverdue);
  if (params.q) {
    const query = String(params.q).toLowerCase();
    list = list.filter(
      (item) =>
        item.applicationNumber.toLowerCase().includes(query) ||
        (item.citizen && item.citizen.fullName.toLowerCase().includes(query))
    );
  }
  return list;
}

export function mockGetAdminApplications(params) {
  const list = filterApplications(params).map((item) => ({
    ...item,
    governorate: item.deliveryAddress ? item.deliveryAddress.governorate : "",
    paymentStatus: item.payment ? item.payment.status : "UNPAID",
    deliveryStatus: item.delivery ? item.delivery.status : null,
    citizen: item.citizen ? { ...item.citizen, nationalIdMasked: maskNationalId(item.citizen.nationalId) } : null,
  }));
  return paginateItems(list, params);
}

export function mockExportAdminApplications(params) {
  const rows = filterApplications(params);
  const lines = ["Application Number,Status,Service,Citizen,Submitted At"];
  for (const row of rows) {
    lines.push([row.applicationNumber, row.status, row.service.name.en, row.citizen ? row.citizen.fullName : "", row.submittedAt || ""].join(","));
  }
  // UTF-8 BOM so Excel opens Arabic names cleanly.
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  return Promise.resolve({
    data: blob,
    headers: { "content-disposition": 'attachment; filename="applications-export.csv"' },
  });
}

export function mockGetAdminApplication(id) {
  const found = db.applications.find((item) => item.id === id && item.status !== "DRAFT");
  if (!found) return mockFail("APPLICATION_NOT_FOUND", 404);
  const copy = structuredClone(found);
  if (copy.delivery) {
    const safeDelivery = { ...copy.delivery };
    delete safeDelivery.deliveryCode;
    copy.deliveryRecord = safeDelivery;
    delete copy.delivery;
  }
  return mockOk(copy);
}

export function mockStartReview(id) {
  const found = db.applications.find((item) => item.id === id);
  if (!found) return mockFail("APPLICATION_NOT_FOUND", 404);
  found.status = "UNDER_REVIEW";
  found.updatedAt = new Date().toISOString();
  return mockOk(found);
}

export function mockApproveApplication(id, note) {
  const found = db.applications.find((item) => item.id === id);
  if (!found) return mockFail("APPLICATION_NOT_FOUND", 404);
  const now = new Date().toISOString();
  found.status = "APPROVED";
  found.decision = { outcome: "APPROVED", decidedAt: now, note: note || null };
  found.credential = { id: nextId(), number: "CRD-2026-" + Math.floor(100000 + Math.random() * 900000), status: "ACTIVE", qrToken: "tok_" + nextId(), issuedAt: now, expiresAt: null };
  found.delivery = { id: nextId(), status: "PENDING_ASSIGNMENT", deliveryCode: "123456", attempts: 0, lastFailure: null, agent: null };
  found.updatedAt = now;
  return mockOk(found);
}

export function mockRejectApplication(id, reasonCode, reason) {
  const found = db.applications.find((item) => item.id === id);
  if (!found) return mockFail("APPLICATION_NOT_FOUND", 404);
  const now = new Date().toISOString();
  found.status = "REJECTED";
  found.decision = { outcome: "REJECTED", decidedAt: now, reasonCode: reasonCode, reason: reason };
  found.updatedAt = now;
  return mockOk(found);
}

export function mockRevokeCredential(credentialId) {
  const now = new Date().toISOString();
  const credential = db.credentials.find((item) => item.id === credentialId);
  if (credential) {
    credential.status = "REVOKED";
    credential.revokedAt = now;
  }
  for (const application of db.applications) {
    if (application.credential && application.credential.id === credentialId) {
      application.credential.status = "REVOKED";
      application.credential.revokedAt = now;
    }
  }
  return mockOk({ revoked: true });
}
