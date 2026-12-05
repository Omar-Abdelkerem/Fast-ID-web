// agentDeliveries.js: agent assigned deliveries, start, confirm with 6-digit code and fail.
// Used by the agent MyDeliveries and DeliveryDetail pages.
import apiClient from "./client";

export function getAgentDeliveries(params) {
  return apiClient.get("/agent/deliveries", { params: params });
}

export function getAgentDelivery(id) {
  return apiClient.get("/agent/deliveries/" + id);
}

export function startAgentDelivery(id) {
  return apiClient.post("/agent/deliveries/" + id + "/start", {});
}

export function confirmAgentDelivery(id, code) {
  return apiClient.post("/agent/deliveries/" + id + "/deliver", { code: code });
}

export function failAgentDelivery(id, body) {
  return apiClient.post("/agent/deliveries/" + id + "/fail", body);
}
