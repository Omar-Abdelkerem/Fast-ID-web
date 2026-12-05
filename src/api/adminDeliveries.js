// adminDeliveries.js: admin deliveries list, detail and agent assignment.
// Used by the admin Deliveries page.
import apiClient from "./client";

export function getAdminDeliveries(params) {
  return apiClient.get("/admin/deliveries", { params: params });
}

export function getAdminDelivery(id) {
  return apiClient.get("/admin/deliveries/" + id);
}

export function assignAdminDelivery(id, agentId) {
  return apiClient.post("/admin/deliveries/" + id + "/assign", { agentId: agentId });
}
