// verify.js: public credential verification by QR token.
// Used by the VerifyResult page.
import apiClient from "./client";
import { useMocks } from "../mock/store";
import { mockVerifyCredential } from "../mock/catalogMock";

export function verifyCredential(qrToken) {
  if (useMocks) return mockVerifyCredential(qrToken);
  return apiClient.get("/verify/" + encodeURIComponent(qrToken));
}
