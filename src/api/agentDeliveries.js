// agentDeliveries.js: agent assigned deliveries, start, confirm with 6-digit code and fail.
// Used by the agent MyDeliveries and DeliveryDetail pages.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import {
  mockConfirmAgentDelivery,
  mockFailAgentDelivery,
  mockGetAgentDeliveries,
  mockGetAgentDelivery,
  mockStartAgentDelivery,
} from "../mock/deliveriesMock";

export function getAgentDeliveries(params) {
  if (useMocks) return mockGetAgentDeliveries(params);
  return apiClient.get("/agent/deliveries", { params: params });
}

export function getAgentDelivery(id) {
  if (useMocks) return mockGetAgentDelivery(id);
  return apiClient.get("/agent/deliveries/" + id);
}

export function startAgentDelivery(id) {
  if (useMocks) return mockStartAgentDelivery(id);
  return apiClient.post("/agent/deliveries/" + id + "/start", {});
}

export function confirmAgentDelivery(id, code) {
  if (useMocks) return mockConfirmAgentDelivery(id, code);
  return apiClient.post("/agent/deliveries/" + id + "/deliver", { deliveryCode: code });
}

export function failAgentDelivery(id, body) {
  if (useMocks) return mockFailAgentDelivery(id, body);
  return apiClient.post("/agent/deliveries/" + id + "/fail", body);
}
