// verify.js: public credential verification by QR token.
// Used by the VerifyResult page.
import apiClient from "./client";

export function verifyCredential(qrToken) {
  return apiClient.get("/verify/" + encodeURIComponent(qrToken));
}
