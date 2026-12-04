// validators.js: small checks used by the forms. Each one returns an error key or "".
// The keys match the texts in locales (for example "auth.validation.passwordLength").
// The server is still the real judge; these only help the user early.

// Egyptian mobile: 01012345678, +201012345678 or 201012345678
const phonePattern = /^(\+20|20|0)1[0125][0-9]{8}$/;

export function isValidEmail(email) {
  // something@something.something with no spaces
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone) {
  return phonePattern.test(phone.trim());
}

// Returns the phone in the 01XXXXXXXXX shape (removes +20 or 20 at the start).
export function normalizePhone(phone) {
  return phone.trim().replace(/^\+?20/, "0");
}

// 3 to 100 characters, at least two words, only letters, spaces and ' - .
export function isValidFullName(fullName) {
  const name = fullName.trim();
  if (name.length < 3 || name.length > 100) return false;
  if (name.split(/\s+/).length < 2) return false;
  // \p{L} means "any letter in any language" (Arabic or English)
  return /^[\p{L}\s'.-]+$/u.test(name);
}

// Password rules from the contract. Returns "" when the password is fine.
export function checkPassword(password, email, nationalId) {
  if (password.length < 8 || password.length > 128) return "passwordLength";
  // needs at least one letter and one digit
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return "passwordLetterDigit";
  const emailName = (email || "").split("@")[0].toLowerCase();
  if (emailName.length >= 3 && password.toLowerCase().includes(emailName)) return "passwordHasEmail";
  if (nationalId && password.includes(nationalId)) return "passwordHasNationalId";
  return "";
}

// Copies server validation errors into a form's errors object.
// The server sends either error.field (one field) or error.details (a list of fields).
export function getServerFieldErrors(error) {
  const fieldErrors = {};
  if (error.details) {
    for (const detail of error.details) {
      if (detail.field) fieldErrors[detail.field] = detail.code;
    }
  } else if (error.field) {
    fieldErrors[error.field] = error.code;
  }
  return fieldErrors;
}

// Looks up a localized message for an API error code.
// Checks an optional feature prefix first (for example "auth.errors."),
// then the shared "errors." table, and finally falls back to "errors.UNKNOWN".
export function getErrorText(code, t, prefix) {
  if (code) {
    if (prefix) {
      const scopedKey = prefix + code;
      if (t(scopedKey) !== scopedKey) return t(scopedKey);
    }
    const commonKey = "errors." + code;
    if (t(commonKey) !== commonKey) return t(commonKey);
  }
  return t("errors.UNKNOWN");
}
