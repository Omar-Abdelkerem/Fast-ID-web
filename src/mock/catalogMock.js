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
        number: found.credentialNumber,
        service: { name: found.service.name },
        holderName: maskHolderName(found.holderName),
        issuedAt: found.issuedAt,
        expiresAt: found.expiresAt,
      },
    });
  }
  if (qrToken === "tok_revoked") {
    return mockOk({
      valid: false,
      status: "REVOKED",
      credential: {
        number: "CRD-2025-000099",
        service: { name: { ar: "بطاقة الرقم القومي", en: "National ID Card" } },
        holderName: "م*** ع***",
        issuedAt: "2025-01-01T10:00:00.000Z",
        expiresAt: "2032-01-01T10:00:00.000Z",
      },
    });
  }
  if (qrToken === "tok_expired") {
    return mockOk({
      valid: false,
      status: "EXPIRED",
      credential: {
        number: "CRD-2020-000010",
        service: { name: { ar: "رخصة قيادة", en: "Driving License" } },
        holderName: "أ*** ح***",
        issuedAt: "2020-01-01T10:00:00.000Z",
        expiresAt: "2025-01-01T10:00:00.000Z",
      },
    });
  }
  return mockFail("CREDENTIAL_NOT_FOUND", 404);
}
