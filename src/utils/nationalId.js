// nationalId.js: checks an Egyptian national ID (14 digits) and reads the birth date and gender from it.
// Used by the register page (live preview) and by the apply wizard.
// Example: 2 98 01 01 12 3456 7 -> century 2 (1900s), year 98, month 01, day 01, governorate 12.

// Birth governorate codes that exist (contract 1.1).
function isValidGovernorateCode(code) {
  if (code >= 1 && code <= 4) return true;
  if (code >= 11 && code <= 19) return true;
  if (code >= 21 && code <= 29) return true;
  if (code >= 31 && code <= 35) return true;
  return code === 88;
}

// Returns { valid, birthDate, gender }. birthDate looks like "1998-01-01".
export function validateNationalId(nationalId) {
  const invalid = { valid: false, birthDate: null, gender: null };
  if (!/^\d{14}$/.test(nationalId)) return invalid;

  const century = nationalId[0];
  if (century !== "2" && century !== "3") return invalid;
  const year = (century === "2" ? 1900 : 2000) + Number(nationalId.slice(1, 3));
  const month = Number(nationalId.slice(3, 5));
  const day = Number(nationalId.slice(5, 7));

  // Build the date and check it did not roll over (for example 31 February) and is not in the future.
  const date = new Date(Date.UTC(year, month - 1, day));
  const isRealDate = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  if (!isRealDate || date.getTime() > Date.now()) return invalid;

  if (!isValidGovernorateCode(Number(nationalId.slice(7, 9)))) return invalid;

  const birthDate = year + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
  // The 13th digit is odd for males and even for females.
  const gender = Number(nationalId[12]) % 2 === 1 ? "MALE" : "FEMALE";
  return { valid: true, birthDate: birthDate, gender: gender };
}
