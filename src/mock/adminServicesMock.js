// adminServicesMock.js: fake admin services CRUD, publish, unpublish and version lookup.
// Called by src/api/adminServices.js in mock mode.
import { db, mockFail, mockOk } from "./store";

function toAdminSummary(service) {
  const copy = { ...service };
  delete copy.versions;
  return copy;
}

export function mockGetAdminServices() {
  return mockOk(db.adminServices.map(toAdminSummary));
}

export function mockGetAdminService(id) {
  const found = db.adminServices.find((item) => item.id === id);
  if (!found) return mockFail("SERVICE_NOT_FOUND", 404);
  return mockOk(toAdminSummary(found));
}

export function mockGetAdminServiceVersion(id, version) {
  const found = db.adminServices.find((item) => item.id === id);
  if (!found || !found.versions[version]) return mockFail("SERVICE_VERSION_NOT_FOUND", 404);
  return mockOk({ version: Number(version), publishedAt: found.publishedAt, definition: found.versions[version] });
}

export function mockCreateAdminService(body) {
  if (db.adminServices.some((item) => item.id === body.id)) {
    return mockFail("SERVICE_ALREADY_EXISTS", 409, { field: "id" });
  }
  const now = new Date().toISOString();
  const draft = { ...body };
  delete draft.id;
  const created = {
    id: body.id,
    availability: "DRAFT",
    draft: draft,
    versions: {},
    publishedVersion: null,
    publishedAt: null,
    hasUnpublishedChanges: true,
    createdAt: now,
    updatedAt: now,
  };
  db.adminServices.unshift(created);
  return mockOk(toAdminSummary(created));
}

export function mockUpdateAdminService(id, body) {
  const found = db.adminServices.find((item) => item.id === id);
  if (!found) return mockFail("SERVICE_NOT_FOUND", 404);
  found.draft = { ...found.draft, ...body };
  found.hasUnpublishedChanges = true;
  found.updatedAt = new Date().toISOString();
  return mockOk(toAdminSummary(found));
}

export function mockPublishAdminService(id) {
  const found = db.adminServices.find((item) => item.id === id);
  if (!found) return mockFail("SERVICE_NOT_FOUND", 404);
  if (found.availability === "PUBLISHED" && !found.hasUnpublishedChanges) {
    return mockFail("NO_CHANGES_TO_PUBLISH", 409);
  }
  const now = new Date().toISOString();
  const nextVersion = (found.publishedVersion || 0) + 1;
  found.availability = "PUBLISHED";
  found.publishedVersion = nextVersion;
  found.publishedAt = now;
  found.hasUnpublishedChanges = false;
  found.versions[nextVersion] = structuredClone(found.draft);
  found.updatedAt = now;
  const publicItem = { id: found.id, ...structuredClone(found.draft), version: nextVersion, publishedAt: now };
  const publicIndex = db.services.findIndex((item) => item.id === id);
  if (publicIndex >= 0) db.services[publicIndex] = publicItem;
  else db.services.push(publicItem);
  return mockOk(toAdminSummary(found));
}

export function mockUnpublishAdminService(id) {
  const found = db.adminServices.find((item) => item.id === id);
  if (!found) return mockFail("SERVICE_NOT_FOUND", 404);
  if (found.availability !== "PUBLISHED") return mockFail("SERVICE_NOT_PUBLISHED", 409);
  found.availability = "UNPUBLISHED";
  found.updatedAt = new Date().toISOString();
  db.services = db.services.filter((item) => item.id !== id);
  return mockOk(toAdminSummary(found));
}

export function mockDeleteAdminService(id) {
  const index = db.adminServices.findIndex((item) => item.id === id);
  if (index === -1) return mockFail("SERVICE_NOT_FOUND", 404);
  if (db.adminServices[index].publishedVersion !== null) {
    return mockFail("SERVICE_CANNOT_BE_DELETED", 409);
  }
  db.adminServices.splice(index, 1);
  db.services = db.services.filter((item) => item.id !== id);
  return mockOk({ id: id, deleted: true });
}
