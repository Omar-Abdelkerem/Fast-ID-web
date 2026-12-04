// seedData.js: sample applications, credentials, deliveries, notifications and audit logs for mock mode.
// Used by src/mock/store.js so every screen has realistic data right away.
import { mockUsers } from "./fixtures";

const hour = 3600 * 1000;
const daysAgo = (days) => new Date(Date.now() - days * 24 * hour).toISOString();
const daysFromNow = (days) => new Date(Date.now() + days * 24 * hour).toISOString();

const address = {
  governorate: "CAIRO",
  city: "Nasr City",
  addressLine: "15 Abbas El Akkad St, Floor 4",
  phone: "01012345678",
  notes: "Near the main square",
};

const nidService = { id: "national-id", name: { ar: "بطاقة الرقم القومي", en: "National ID Card" }, category: "IDENTITY", version: 1 };
const licService = { id: "driving-license", name: { ar: "رخصة قيادة", en: "Driving License" }, category: "LICENSE", version: 1 };
const birthService = { id: "birth-certificate", name: { ar: "شهادة ميلاد مميكنة", en: "Digital Birth Certificate" }, category: "CIVIL_RECORD", version: 1 };

export function createSeedApplications() {
  const agentInfo = { id: mockUsers.AGENT.id, fullName: mockUsers.AGENT.fullName, phone: mockUsers.AGENT.phone };
  return [
    {
      id: "app-001", applicationNumber: "APP-2026-000101", status: "SUBMITTED",
      service: nidService, serviceVersion: 1, citizen: mockUsers.CITIZEN,
      data: { reason: "REPLACEMENT", notes: "Lost last week" },
      statusHistory: [{ status: "SUBMITTED", at: daysAgo(2) }],
      attachments: [{ id: "att-1", requirementKey: "personalPhoto", originalName: "photo.jpg", mimeType: "image/jpeg", sizeBytes: 145000, uploadedAt: daysAgo(2) }],
      deliveryAddress: address,
      payment: { status: "PAID", amount: { amount: 5000, currency: "EGP" }, paidAt: daysAgo(2) },
      submittedAt: daysAgo(2), dueAt: daysFromNow(1), isOverdue: false,
      decision: null, credential: null, delivery: null,
      createdAt: daysAgo(2), updatedAt: daysAgo(2),
    },
    {
      id: "app-002", applicationNumber: "APP-2026-000102", status: "UNDER_REVIEW",
      service: licService, serviceVersion: 1, citizen: mockUsers.CITIZEN,
      data: { licenseClass: "PRIVATE", hasPreviousLicense: false },
      statusHistory: [{ status: "SUBMITTED", at: daysAgo(6) }, { status: "UNDER_REVIEW", at: daysAgo(5) }],
      attachments: [{ id: "att-2", requirementKey: "medicalCertificate", originalName: "medical.pdf", mimeType: "application/pdf", sizeBytes: 320000, uploadedAt: daysAgo(6) }],
      deliveryAddress: address,
      payment: { status: "PAID", amount: { amount: 12000, currency: "EGP" }, paidAt: daysAgo(6) },
      submittedAt: daysAgo(6), dueAt: daysAgo(1), isOverdue: true,
      decision: null, credential: null, delivery: null,
      createdAt: daysAgo(6), updatedAt: daysAgo(5),
    },
    {
      id: "app-003", applicationNumber: "APP-2026-000103", status: "OUT_FOR_DELIVERY",
      service: nidService, serviceVersion: 1, citizen: mockUsers.CITIZEN,
      data: { reason: "FIRST_ISSUE" },
      statusHistory: [{ status: "SUBMITTED", at: daysAgo(4) }, { status: "UNDER_REVIEW", at: daysAgo(3) }, { status: "APPROVED", at: daysAgo(3) }, { status: "OUT_FOR_DELIVERY", at: daysAgo(1) }],
      attachments: [], deliveryAddress: address,
      payment: { status: "PAID", amount: { amount: 5000, currency: "EGP" }, paidAt: daysAgo(4) },
      submittedAt: daysAgo(4), dueAt: daysFromNow(2), isOverdue: false,
      decision: { outcome: "APPROVED", decidedAt: daysAgo(3), note: "All documents verified" },
      credential: { id: "cred-001", number: "CRD-2026-000001", status: "ACTIVE", qrToken: "tok_active_001", issuedAt: daysAgo(3), expiresAt: daysFromNow(365 * 7) },
      delivery: { id: "del-001", status: "OUT_FOR_DELIVERY", deliveryCode: "482910", attempts: 0, lastFailure: null, agent: agentInfo },
      createdAt: daysAgo(4), updatedAt: daysAgo(1),
    },
    {
      id: "app-004", applicationNumber: "APP-2026-000104", status: "DELIVERED",
      service: birthService, serviceVersion: 1, citizen: mockUsers.CITIZEN,
      data: { childName: "سلمى محمد علي", childBirthDate: "2024-05-10" },
      statusHistory: [{ status: "SUBMITTED", at: daysAgo(10) }, { status: "APPROVED", at: daysAgo(9) }, { status: "DELIVERED", at: daysAgo(8) }],
      attachments: [], deliveryAddress: address,
      payment: { status: "NOT_REQUIRED", amount: { amount: 0, currency: "EGP" }, paidAt: null },
      submittedAt: daysAgo(10), dueAt: daysAgo(8), isOverdue: false,
      decision: { outcome: "APPROVED", decidedAt: daysAgo(9) },
      credential: { id: "cred-002", number: "CRD-2026-000002", status: "ACTIVE", qrToken: "tok_active_002", issuedAt: daysAgo(9), expiresAt: null },
      delivery: { id: "del-002", status: "DELIVERED", deliveryCode: "119204", attempts: 1, deliveredAt: daysAgo(8), lastFailure: null, agent: agentInfo },
      createdAt: daysAgo(10), updatedAt: daysAgo(8),
    },
    {
      id: "app-005", applicationNumber: "APP-2026-000105", status: "REJECTED",
      service: licService, serviceVersion: 1, citizen: mockUsers.CITIZEN,
      data: { licenseClass: "MOTORCYCLE" },
      statusHistory: [{ status: "SUBMITTED", at: daysAgo(12) }, { status: "REJECTED", at: daysAgo(11) }],
      attachments: [], deliveryAddress: address,
      payment: { status: "PAID", amount: { amount: 12000, currency: "EGP" }, paidAt: daysAgo(12) },
      submittedAt: daysAgo(12), dueAt: daysAgo(7), isOverdue: false,
      decision: { outcome: "REJECTED", decidedAt: daysAgo(11), reasonCode: "UNCLEAR_DOCUMENTS", reason: "The medical certificate photo is blurry." },
      credential: null, delivery: null,
      createdAt: daysAgo(12), updatedAt: daysAgo(11),
    },
  ];
}

export function createSeedCredentials() {
  return [
    { id: "cred-001", number: "CRD-2026-000001", credentialNumber: "CRD-2026-000001", status: "ACTIVE", service: nidService, applicationId: "app-003", holderName: mockUsers.CITIZEN.fullName, qrToken: "tok_active_001", issuedAt: daysAgo(3), expiresAt: daysFromNow(365 * 7), revokedAt: null },
    { id: "cred-002", number: "CRD-2026-000002", credentialNumber: "CRD-2026-000002", status: "ACTIVE", service: birthService, applicationId: "app-004", holderName: mockUsers.CITIZEN.fullName, qrToken: "tok_active_002", issuedAt: daysAgo(9), expiresAt: null, revokedAt: null },
  ];
}

export function createSeedNotifications() {
  return [
    { id: "notif-1", userId: mockUsers.CITIZEN.id, type: "DELIVERY_OUT_FOR_DELIVERY", isRead: false, readAt: null, title: { ar: "طلبك في الطريق للتوصيل", en: "Your document is out for delivery" }, body: { ar: "المندوب كريم أحمد في طريقه إليك لتسليم بطاقة الرقم القومي.", en: "Agent Karim Ahmed is on the way with your National ID Card." }, entity: { type: "APPLICATION", id: "app-003" }, createdAt: daysAgo(1) },
    { id: "notif-2", userId: mockUsers.CITIZEN.id, type: "APPLICATION_APPROVED", isRead: true, readAt: daysAgo(2), title: { ar: "تمت الموافقة على طلبك", en: "Your application was approved" }, body: { ar: "تمت الموافقة على طلب بطاقة الرقم القومي رقم APP-2026-000103.", en: "Application APP-2026-000103 was approved." }, entity: { type: "APPLICATION", id: "app-003" }, createdAt: daysAgo(3) },
    { id: "notif-3", userId: mockUsers.AGENT.id, type: "DELIVERY_ASSIGNED", isRead: false, readAt: null, title: { ar: "تم تعيين مهمة توصيل جديدة", en: "New delivery assigned" }, body: { ar: "تم إسناد التوصيل رقم APP-2026-000101 إليك في الجيزة.", en: "Delivery APP-2026-000101 in Giza was assigned to you." }, entity: { type: "DELIVERY", id: "del-003" }, createdAt: daysAgo(1) },
  ];
}

export function createSeedDeliveries() {
  return [
    {
      id: "del-001", status: "OUT_FOR_DELIVERY", applicationId: "app-003", applicationNumber: "APP-2026-000103",
      serviceName: nidService.name, recipientName: mockUsers.CITIZEN.fullName, deliveryAddress: address,
      agent: { id: mockUsers.AGENT.id, fullName: mockUsers.AGENT.fullName },
      deliveryCode: "482910", attempts: 0, wrongCodeAttempts: 0, lastFailure: null,
      createdAt: daysAgo(3), updatedAt: daysAgo(1), deliveredAt: null,
    },
    {
      id: "del-002", status: "DELIVERED", applicationId: "app-004", applicationNumber: "APP-2026-000104",
      serviceName: birthService.name, recipientName: mockUsers.CITIZEN.fullName, deliveryAddress: address,
      agent: { id: mockUsers.AGENT.id, fullName: mockUsers.AGENT.fullName },
      deliveryCode: "119204", attempts: 1, wrongCodeAttempts: 0, lastFailure: null,
      createdAt: daysAgo(9), updatedAt: daysAgo(8), deliveredAt: daysAgo(8),
    },
    {
      id: "del-003", status: "ASSIGNED", applicationId: "app-001", applicationNumber: "APP-2026-000101",
      serviceName: nidService.name, recipientName: mockUsers.CITIZEN.fullName,
      deliveryAddress: { governorate: "GIZA", city: "Dokki", addressLine: "8 Tahrir St", phone: "01012345678", notes: "" },
      agent: { id: mockUsers.AGENT.id, fullName: mockUsers.AGENT.fullName },
      deliveryCode: "654321", attempts: 0, wrongCodeAttempts: 0, lastFailure: null,
      createdAt: daysAgo(2), updatedAt: daysAgo(1), deliveredAt: null,
    },
    {
      id: "del-004", status: "PENDING_ASSIGNMENT", applicationId: "app-002", applicationNumber: "APP-2026-000102",
      serviceName: licService.name, recipientName: mockUsers.CITIZEN.fullName,
      deliveryAddress: { governorate: "ALEXANDRIA", city: "Smouha", addressLine: "22 Fawzy Moaz St", phone: "01012345678", notes: "" },
      agent: null, deliveryCode: "778899", attempts: 0, wrongCodeAttempts: 0, lastFailure: null,
      createdAt: daysAgo(1), updatedAt: daysAgo(1), deliveredAt: null,
    },
  ];
}

export function createSeedAuditLogs() {
  return [
    { id: "log-1", action: "APPLICATION_SUBMITTED", entityType: "APPLICATION", entityId: "app-001", actor: { id: mockUsers.CITIZEN.id, fullName: mockUsers.CITIZEN.fullName, role: "CITIZEN" }, details: { applicationNumber: "APP-2026-000101" }, createdAt: daysAgo(2) },
    { id: "log-2", action: "APPLICATION_APPROVED", entityType: "APPLICATION", entityId: "app-003", actor: { id: mockUsers.ADMIN.id, fullName: mockUsers.ADMIN.fullName, role: "ADMIN" }, details: { applicationNumber: "APP-2026-000103" }, createdAt: daysAgo(3) },
    { id: "log-3", action: "DELIVERY_ASSIGNED", entityType: "DELIVERY", entityId: "del-001", actor: { id: mockUsers.ADMIN.id, fullName: mockUsers.ADMIN.fullName, role: "ADMIN" }, details: { agentId: mockUsers.AGENT.id }, createdAt: daysAgo(2) },
  ];
}
