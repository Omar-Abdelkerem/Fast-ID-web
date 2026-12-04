// deliveriesMock.js: fake admin and agent delivery endpoints (including the 6-digit code and 5-try lock).
// Called by src/api/adminDeliveries.js and src/api/agentDeliveries.js in mock mode.
import { db, getActiveMockUser, mockFail, mockOk, paginateItems } from "./store";

export function mockGetAdminDeliveries(params) {
  let list = [...db.deliveries];
  if (params && params.status) {
    const allowed = String(params.status).split(",");
    list = list.filter((item) => allowed.includes(item.status));
  }
  if (params && params.governorate) {
    list = list.filter((item) => item.deliveryAddress && item.deliveryAddress.governorate === params.governorate);
  }
  if (params && params.agentId) {
    list = list.filter((item) => item.agent && item.agent.id === params.agentId);
  }
  if (params && (params.unassigned === true || params.unassigned === "true")) {
    list = list.filter((item) => !item.agent);
  }
  return paginateItems(list, params);
}

export function mockGetAdminDelivery(id) {
  const found = db.deliveries.find((item) => item.id === id);
  if (!found) return mockFail("DELIVERY_NOT_FOUND", 404);
  return mockOk(found);
}

export function mockAssignDelivery(id, agentId) {
  const delivery = db.deliveries.find((item) => item.id === id);
  if (!delivery) return mockFail("DELIVERY_NOT_FOUND", 404);
  const agent = db.users.find((item) => item.id === agentId && item.role === "AGENT" && item.isActive);
  if (!agent) return mockFail("AGENT_NOT_FOUND", 404);
  const now = new Date().toISOString();
  delivery.agent = { id: agent.id, fullName: agent.fullName };
  delivery.status = "ASSIGNED";
  delivery.assignedAt = now;
  delivery.updatedAt = now;
  return mockOk(delivery);
}

export function mockGetAgentDeliveries(params) {
  const user = getActiveMockUser();
  let list = db.deliveries.filter((item) => item.agent && user && item.agent.id === user.id);
  if (params && params.status) {
    const allowed = String(params.status).split(",");
    list = list.filter((item) => allowed.includes(item.status));
  }
  return paginateItems(list, params);
}

export function mockGetAgentDelivery(id) {
  const found = db.deliveries.find((item) => item.id === id);
  if (!found) return mockFail("DELIVERY_NOT_FOUND", 404);
  return mockOk(found);
}

export function mockStartAgentDelivery(id) {
  const delivery = db.deliveries.find((item) => item.id === id);
  if (!delivery) return mockFail("DELIVERY_NOT_FOUND", 404);
  delivery.status = "OUT_FOR_DELIVERY";
  delivery.updatedAt = new Date().toISOString();
  return mockOk(delivery);
}

export function mockConfirmAgentDelivery(id, code) {
  const delivery = db.deliveries.find((item) => item.id === id);
  if (!delivery) return mockFail("DELIVERY_NOT_FOUND", 404);
  if (delivery.wrongCodeAttempts >= 5) {
    return mockFail("DELIVERY_CODE_LOCKED", 409);
  }
  if (String(code) !== String(delivery.deliveryCode)) {
    delivery.wrongCodeAttempts = (delivery.wrongCodeAttempts || 0) + 1;
    if (delivery.wrongCodeAttempts >= 5) {
      return mockFail("DELIVERY_CODE_LOCKED", 409);
    }
    return mockFail("INVALID_DELIVERY_CODE", 400);
  }
  const now = new Date().toISOString();
  delivery.status = "DELIVERED";
  delivery.attempts = delivery.attempts + 1;
  delivery.deliveredAt = now;
  delivery.updatedAt = now;
  return mockOk(delivery);
}

export function mockFailAgentDelivery(id, body) {
  const delivery = db.deliveries.find((item) => item.id === id);
  if (!delivery) return mockFail("DELIVERY_NOT_FOUND", 404);
  const now = new Date().toISOString();
  delivery.status = "FAILED_ATTEMPT";
  delivery.attempts = delivery.attempts + 1;
  delivery.lastFailure = { reasonCode: body.reasonCode, reason: body.reason || null, at: now };
  delivery.updatedAt = now;
  return mockOk(delivery);
}
