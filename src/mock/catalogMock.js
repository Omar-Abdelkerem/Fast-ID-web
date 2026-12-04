// catalogMock.js: fake public catalog, reference governorates, public settings and verify endpoints.
// Called by src/api/services.js, reference.js, settings.js and verify.js in mock mode.
import { mockGovernorates } from "./fixtures";
import { db, mockFail, mockOk } from "./store";

export function mockGetGovernorates() {
  return mockOk(mockGovernorates);
}

export function mockGetHealth() {
  return mockOk({ status: "ok" });
}

export function mockGetSettings() {
  return mockOk(db.settings);
}

export function mockGetServices(category) {
  let list = db.services;
  if (category) {
    list = list.filter((item) => item.category === category);
  }
  return mockOk(list);
}

export function mockGetService(id) {
  const service = db.services.find((item) => item.id === id);
  if (!service) return mockFail("SERVICE_NOT_FOUND", 404);
  return mockOk(service);
}

function maskHolderName(fullName) {
  const parts = String(fullName || "").trim().split(/\s+/);
  return parts.map((word) => word[0] + "***").join(" ");
}

export function mockVerifyCredential(qrToken) {
  const found = db.credentials.find((item) => item.qrToken === qrToken);
  if (found) {
    return mockOk({
      valid: found.status === "ACTIVE",
      status: found.status,
      credential: {
        credentialNumber: found.credentialNumber,
        serviceName: found.service.name,
        holderNameMasked: maskHolderName(found.holderName),
        issuedAt: found.issuedAt,
        expiresAt: found.expiresAt,
        revokedAt: found.revokedAt,
      },
    });
  }
  if (qrToken === "tok_revoked") {
    return mockOk({
      valid: false,
      status: "REVOKED",
      credential: {
        credentialNumber: "CRD-2025-000099",
        serviceName: { ar: "بطاقة الرقم القومي", en: "National ID Card" },
        holderNameMasked: "م*** ع***",
        issuedAt: "2025-01-01T10:00:00.000Z",
        expiresAt: "2032-01-01T10:00:00.000Z",
        revokedAt: "2026-06-15T12:00:00.000Z",
      },
    });
  }
  if (qrToken === "tok_expired") {
    return mockOk({
      valid: false,
      status: "EXPIRED",
      credential: {
        credentialNumber: "CRD-2020-000010",
        serviceName: { ar: "رخصة قيادة", en: "Driving License" },
        holderNameMasked: "أ*** ح***",
        issuedAt: "2020-01-01T10:00:00.000Z",
        expiresAt: "2025-01-01T10:00:00.000Z",
        revokedAt: null,
      },
    });
  }
  return mockFail("CREDENTIAL_NOT_FOUND", 404);
}
