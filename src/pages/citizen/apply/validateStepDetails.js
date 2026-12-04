// validateStepDetails.js: plain validation functions for Step 1 (dynamic answers) and Step 3 (address).
// Returns an object of { fieldKey: translatedErrorMessage } — empty object means valid.
import { isValidPhone } from "../../../utils/validators";

function validateOneField(field, rawValue, checkRequired, t) {
  const rules = field.validation || {};
  if (field.type === "CHECKBOX") {
    if (checkRequired && field.required && !rawValue) return t("apply.validation.required");
    return "";
  }
  const text = rawValue === null || rawValue === undefined ? "" : String(rawValue).trim();
  if (!text) {
    return checkRequired && field.required ? t("apply.validation.required") : "";
  }
  if (field.type === "NUMBER") {
    const number = Number(text);
    if (isNaN(number)) return t("apply.validation.invalidNumber");
    if (rules.min !== undefined && number < rules.min) return t("apply.validation.min").replace("{min}", rules.min);
    if (rules.max !== undefined && number > rules.max) return t("apply.validation.max").replace("{max}", rules.max);
    return "";
  }
  if (field.type === "DATE") {
    // Expect YYYY-MM-DD from the date input
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return t("apply.validation.invalidDate");
    if (rules.minDate && text < rules.minDate) return t("apply.validation.minDate").replace("{minDate}", rules.minDate);
    if (rules.maxDate && text > rules.maxDate) return t("apply.validation.maxDate").replace("{maxDate}", rules.maxDate);
    return "";
  }
  if (field.type === "SELECT" && Array.isArray(field.options)) {
    const valid = field.options.some((opt) => opt.value === text);
    if (!valid) return t("apply.validation.invalidOption");
    return "";
  }
  if (rules.minLength && text.length < rules.minLength) return t("apply.validation.minLength").replace("{min}", rules.minLength);
  if (rules.maxLength && text.length > rules.maxLength) return t("apply.validation.maxLength").replace("{max}", rules.maxLength);
  if (rules.pattern) {
    try {
      if (!new RegExp(rules.pattern).test(text)) return t("apply.validation.pattern");
    } catch {
      // Ignore an invalid regex pattern from the service definition.
    }
  }
  return "";
}

export function validateAnswers(fields, answers, checkRequired, t) {
  const errors = {};
  for (const field of fields || []) {
    const message = validateOneField(field, answers[field.key], checkRequired, t);
    if (message) errors[field.key] = message;
  }
  return errors;
}

export function validateAddress(address, checkRequired, t) {
  const errors = {};
  const city = (address.city || "").trim();
  const line = (address.addressLine || "").trim();
  const phone = (address.phone || "").trim();
  const notes = (address.notes || "").trim();

  if (checkRequired && !address.governorate) errors.governorate = t("apply.delivery.validation.governorateRequired");
  if ((checkRequired || city) && city.length < 2) errors.city = t("apply.delivery.validation.cityMin");
  else if (city.length > 60) errors.city = t("apply.delivery.validation.cityMax");
  if ((checkRequired || line) && line.length < 5) errors.addressLine = t("apply.delivery.validation.addressMin");
  else if (line.length > 200) errors.addressLine = t("apply.delivery.validation.addressMax");
  if ((checkRequired || phone) && !isValidPhone(phone)) errors.phone = t("apply.delivery.validation.phoneInvalid");
  if (notes.length > 300) errors.notes = t("apply.delivery.validation.notesMax");
  return errors;
}

export function isAddressEmpty(address) {
  return (
    !address.governorate &&
    !(address.city || "").trim() &&
    !(address.addressLine || "").trim() &&
    !(address.notes || "").trim()
  );
}

// Normalizes Step 1 values for PATCH /applications/:id (numbers as Number, empty as null)
// and returns only the fields that changed from savedData.
export function buildAnswerPatch(fields, answers, savedData) {
  const prev = savedData || {};
  const patch = {};
  for (const field of fields || []) {
    const raw = answers[field.key];
    let normalized = null;
    if (field.type === "CHECKBOX") {
      normalized = Boolean(raw);
    } else {
      const text = raw === null || raw === undefined ? "" : String(raw).trim();
      if (text !== "") {
        normalized = field.type === "NUMBER" ? Number(text) : text;
      }
    }
    const oldVal = prev[field.key] === undefined ? null : prev[field.key];
    if (normalized !== oldVal) {
      patch[field.key] = normalized;
    }
  }
  return patch;
}
