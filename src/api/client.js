// client.js: the ONE axios instance that every file in src/api uses.
// It sends the login cookie, returns the API answer { success, data, meta },
// and turns every failure into a simple object: { code, field, details, status, retryAfter }.
import axios from "axios";

// The base address comes from an environment variable. Empty means "same site".
const baseOrigin = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

const apiClient = axios.create({
  baseURL: baseOrigin + "/api/v1",
  withCredentials: true, // send the login cookie with every request
  timeout: 30000,
});

// AuthContext gives us one function to call for errors that concern the whole app
// (UNAUTHENTICATED, PASSWORD_CHANGE_REQUIRED, ACCOUNT_DISABLED, RATE_LIMITED).
let globalErrorHandler = null;
export function setGlobalErrorHandler(handlerFunction) {
  globalErrorHandler = handlerFunction;
}

const globalCodes = ["UNAUTHENTICATED", "PASSWORD_CHANGE_REQUIRED", "ACCOUNT_DISABLED", "RATE_LIMITED"];

// Called by handleFailure (and by mock mode) to react to app-wide errors.
export function notifyGlobalError(simpleError) {
  if (globalErrorHandler && globalCodes.includes(simpleError.code)) {
    globalErrorHandler(simpleError);
  }
}

// A failed download (responseType "blob") hides the JSON error inside a Blob. Read it back.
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
  // Downloads keep the whole response because we need the file name from the headers.
  if (response.config.responseType === "blob") return response;
  if (!response.data || response.data.success !== true) {
    throw { code: "INVALID_RESPONSE", status: response.status };
  }
  return response.data;
}

// Parses Retry-After header as either seconds ("60") or an HTTP date string.
function parseRetryAfter(headerValue) {
  if (!headerValue) return 0;
  const asSeconds = Number(headerValue);
  if (!isNaN(asSeconds) && asSeconds > 0) return Math.ceil(asSeconds);
  const targetMs = Date.parse(headerValue);
  if (!isNaN(targetMs)) return Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
  return 0;
}

async function handleFailure(error) {
  // No answer at all: the server is down or there is no internet.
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
    // Seconds to wait after RATE_LIMITED (the server sends it in the Retry-After header).
    retryAfter: parseRetryAfter(error.response.headers["retry-after"]),
  };
  // Some requests (like checking the session on start) ask us not to react globally.
  const skipGlobal = error.config && error.config.skipGlobalErrors;
  if (!skipGlobal) {
    notifyGlobalError(simpleError);
  }
  throw simpleError;
}

apiClient.interceptors.response.use(handleSuccess, handleFailure);

// Full address of an API path, used where axios cannot be used (the live notifications stream).
export function getApiUrl(path) {
  return apiClient.defaults.baseURL + path;
}

export default apiClient;
