// client.js: shared axios instance for all API requests.
import axios from "axios";

const baseOrigin = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

const apiClient = axios.create({
  baseURL: baseOrigin + "/api/v1",
  withCredentials: true,
  timeout: 30000,
});

let globalErrorHandler = null;
export function setGlobalErrorHandler(handlerFunction) {
  globalErrorHandler = handlerFunction;
}

const globalCodes = ["UNAUTHENTICATED", "PASSWORD_CHANGE_REQUIRED", "ACCOUNT_DISABLED", "RATE_LIMITED"];

async function readErrorBody(response) {
  if (response.data instanceof Blob) {
    try {
      return JSON.parse(await response.data.text());
    } catch {
      return null;
    }
  }
  return response.data;
}

function handleSuccess(response) {
  if (response.config.responseType === "blob") return response;
  if (!response.data || response.data.success !== true) {
    throw { code: "INVALID_RESPONSE", status: response.status };
  }
  return response.data;
}

async function handleFailure(error) {
  if (!error.response) {
    throw { code: "NETWORK_ERROR", status: 0 };
  }
  const body = await readErrorBody(error.response);
  const apiError = body && body.error;
  const simpleError = {
    code: apiError ? apiError.code : "UNKNOWN",
    field: apiError ? apiError.field : undefined,
    details: apiError ? apiError.details : undefined,
    status: error.response.status,
    retryAfter: Number(error.response.headers["retry-after"]) || 0,
  };
  const skipGlobal = error.config && error.config.skipGlobalErrors;
  if (!skipGlobal && globalErrorHandler && globalCodes.includes(simpleError.code)) {
    globalErrorHandler(simpleError);
  }
  throw simpleError;
}

apiClient.interceptors.response.use(handleSuccess, handleFailure);

export function getApiUrl(path) {
  return apiClient.defaults.baseURL + path;
}

export default apiClient;
