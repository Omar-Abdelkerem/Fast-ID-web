// adminDeliveries.js: admin deliveries list, detail and agent assignment.
// Used by the admin Deliveries page.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import { mockAssignDelivery, mockGetAdminDeliveries, mockGetAdminDelivery } from "../mock/deliveriesMock";

export function getAdminDeliveries(params) {
  if (useMocks) return mockGetAdminDeliveries(params);
  return apiClient.get("/admin/deliveries", { params: params });
}

export function getAdminDelivery(id) {
  if (useMocks) return mockGetAdminDelivery(id);
  return apiClient.get("/admin/deliveries/" + id);
}

export function assignAdminDelivery(id, agentId) {
  if (useMocks) return mockAssignDelivery(id, agentId);
  return apiClient.post("/admin/deliveries/" + id + "/assign", { agentId: agentId });
}
