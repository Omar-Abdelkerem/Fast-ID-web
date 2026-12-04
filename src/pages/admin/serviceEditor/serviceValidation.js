// serviceValidation.js: default form state, plain validation and payload conversion for ServiceEditor.
// Replaces the old 302-line Zod schema with plain JS functions.

// Lowercase slug: 3-60 chars, letters/digits separated by single dashes (no "--")
const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// camelCase key: starts with a lowercase letter, letters and digits only, up to 40 chars
const keyPattern = /^[a-z][a-zA-Z0-9]{0,39}$/;

export function createEmptyServiceForm() {
  return {
    id: "",
    nameAr: "",
    nameEn: "",
    descAr: "",
    descEn: "",
    category: "IDENTITY",
    feeEgp: "0",
    slaDays: "3",
    neverExpires: false,
    validityYears: "5",
    requiredDocuments: [],
    fields: [],
  };
}

export function createEmptyField() {
  return {
    key: "",
    labelAr: "",
    labelEn: "",
    helpTextAr: "",
    helpTextEn: "",
    type: "TEXT",
    required: false,
    options: [],
    minLength: "",
    maxLength: "",
    pattern: "",
    min: "",
    max: "",
    minDate: "",
    maxDate: "",
  };
}

function numToStr(val) {
  return val === undefined || val === null ? "" : String(val);
}

export function serviceToForm(service) {
  const draft = service.draft;
  return {
    id: service.id,
    nameAr: (draft.name && draft.name.ar) || "",
    nameEn: (draft.name && draft.name.en) || "",
    descAr: (draft.description && draft.description.ar) || "",
    descEn: (draft.description && draft.description.en) || "",
    category: draft.category || "IDENTITY",
    feeEgp: String(((draft.fee && draft.fee.amount) || 0) / 100),
    slaDays: String(draft.slaDays || 1),
    neverExpires: draft.validityYears === null,
    validityYears: draft.validityYears === null ? "" : String(draft.validityYears),
    requiredDocuments: (draft.requiredDocuments || []).map((doc) => ({
      key: doc.key,
      labelAr: (doc.label && doc.label.ar) || "",
      labelEn: (doc.label && doc.label.en) || "",
      required: Boolean(doc.required),
      allowedMimeTypes: doc.allowedMimeTypes || ["application/pdf", "image/jpeg"],
      maxSizeMb: String(Math.round((doc.maxSizeBytes / 1048576) * 100) / 100),
    })),
    fields: (draft.formSchema && draft.formSchema.fields ? draft.formSchema.fields : []).map((field) => {
      const rules = field.validation || {};
      return {
        key: field.key,
        labelAr: (field.label && field.label.ar) || "",
        labelEn: (field.label && field.label.en) || "",
        helpTextAr: (field.helpText && field.helpText.ar) || "",
        helpTextEn: (field.helpText && field.helpText.en) || "",
        type: field.type || "TEXT",
        required: Boolean(field.required),
        options: (field.options || []).map((opt) => ({
          value: opt.value,
          labelAr: (opt.label && opt.label.ar) || "",
          labelEn: (opt.label && opt.label.en) || "",
        })),
        minLength: numToStr(rules.minLength),
        maxLength: numToStr(rules.maxLength),
        pattern: rules.pattern || "",
        min: numToStr(rules.min),
        max: numToStr(rules.max),
        minDate: rules.minDate || "",
        maxDate: rules.maxDate || "",
      };
    }),
  };
}

function validateDocuments(docs, t) {
  if (docs.length > 10) return t("adminServices.validation.tooMany");
  const seen = new Set();
  for (const doc of docs) {
    const key = doc.key.trim();
    if (!keyPattern.test(key)) return t("adminServices.validation.invalidKey");
    if (seen.has(key)) return t("adminServices.validation.duplicate");
    seen.add(key);
    if (!doc.labelAr.trim() || !doc.labelEn.trim()) return t("adminServices.validation.required");
    if (!doc.allowedMimeTypes || doc.allowedMimeTypes.length === 0) return t("adminServices.validation.atLeastOne");
    const size = Number(doc.maxSizeMb);
    if (isNaN(size) || size <= 0 || size > 10) return t("adminServices.validation.sizeRange");
  }
  return "";
}

function validateFields(fields, t) {
  if (fields.length > 30) return t("adminServices.validation.tooMany");
  const seen = new Set();
  for (const field of fields) {
    const key = field.key.trim();
    if (!keyPattern.test(key)) return t("adminServices.validation.invalidKey");
    if (seen.has(key)) return t("adminServices.validation.duplicate");
    seen.add(key);
    if (!field.labelAr.trim() || !field.labelEn.trim()) return t("adminServices.validation.required");
    const hasHelpAr = Boolean(field.helpTextAr && field.helpTextAr.trim());
    const hasHelpEn = Boolean(field.helpTextEn && field.helpTextEn.trim());
    if (hasHelpAr !== hasHelpEn) return t("adminServices.validation.bothLanguages");
    if (field.type === "SELECT") {
      if (field.options.length < 2 || field.options.length > 50) return t("adminServices.validation.optionsCount");
      const optVals = new Set();
      for (const opt of field.options) {
        if (!opt.value.trim() || !opt.labelAr.trim() || !opt.labelEn.trim()) return t("adminServices.validation.required");
        if (optVals.has(opt.value.trim())) return t("adminServices.validation.duplicate");
        optVals.add(opt.value.trim());
      }
    }
    if (field.type === "TEXT" || field.type === "TEXTAREA") {
      if (field.minLength !== "" && field.maxLength !== "" && Number(field.minLength) > Number(field.maxLength)) {
        return t("adminServices.validation.minAboveMax");
      }
      if (field.pattern && field.pattern.trim()) {
        try { new RegExp(field.pattern.trim()); } catch { return t("adminServices.validation.invalidRegex"); }
      }
    }
    if (field.type === "NUMBER") {
      if (field.min !== "" && isNaN(Number(field.min))) return t("adminServices.validation.notNumber");
      if (field.max !== "" && isNaN(Number(field.max))) return t("adminServices.validation.notNumber");
      if (field.min !== "" && field.max !== "" && Number(field.min) > Number(field.max)) {
        return t("adminServices.validation.minAboveMax");
      }
    }
    if (field.type === "DATE" && field.minDate && field.maxDate && field.minDate > field.maxDate) {
      return t("adminServices.validation.minAfterMax");
    }
  }
  return "";
}

export function validateServiceForm(form, isNew, t) {
  const errors = {};
  const slug = form.id.trim();
  if (isNew && (slug.length < 3 || slug.length > 60 || !slugPattern.test(slug))) {
    errors.id = t("adminServices.validation.invalidSlug");
  }
  if (!form.nameAr.trim() || !form.nameEn.trim()) errors.name = t("adminServices.validation.required");
  else if (form.nameAr.trim().length > 100 || form.nameEn.trim().length > 100) errors.name = t("adminServices.validation.tooLong");
  if (!form.descAr.trim() || !form.descEn.trim()) errors.description = t("adminServices.validation.required");
  else if (form.descAr.trim().length > 500 || form.descEn.trim().length > 500) errors.description = t("adminServices.validation.tooLong");
  const fee = Number(form.feeEgp);
  const feeText = String(form.feeEgp).trim();
  // Allow up to 2 decimal places
  const validFeeFormat = /^\d+(\.\d{1,2})?$/.test(feeText);
  if (!validFeeFormat || isNaN(fee) || fee < 0 || fee > 100000) errors.feeEgp = t("adminServices.validation.feeRange");
  const sla = Number(form.slaDays);
  if (!Number.isInteger(sla) || sla < 1 || sla > 90) errors.slaDays = t("adminServices.validation.intRange");
  if (!form.neverExpires) {
    const years = Number(form.validityYears);
    if (!Number.isInteger(years) || years < 1 || years > 30) errors.validityYears = t("adminServices.validation.intRange");
  }
  const docError = validateDocuments(form.requiredDocuments, t);
  if (docError) errors.documents = docError;
  const fieldError = validateFields(form.fields, t);
  if (fieldError) errors.fields = fieldError;
  return errors;
}

function buildFieldValidation(field) {
  const rules = {};
  if (field.type === "TEXT" || field.type === "TEXTAREA") {
    if (field.minLength !== "") rules.minLength = Number(field.minLength);
    if (field.maxLength !== "") rules.maxLength = Number(field.maxLength);
    if (field.pattern && field.pattern.trim()) rules.pattern = field.pattern.trim();
  } else if (field.type === "NUMBER") {
    if (field.min !== "") rules.min = Number(field.min);
    if (field.max !== "") rules.max = Number(field.max);
  } else if (field.type === "DATE") {
    if (field.minDate) rules.minDate = field.minDate;
    if (field.maxDate) rules.maxDate = field.maxDate;
  }
  return rules;
}

export function formToServicePayload(form, isNew) {
  const payload = {
    name: { ar: form.nameAr.trim(), en: form.nameEn.trim() },
    description: { ar: form.descAr.trim(), en: form.descEn.trim() },
    category: form.category,
    fee: { amount: Math.round(Number(form.feeEgp) * 100), currency: "EGP" },
    slaDays: Number(form.slaDays),
    validityYears: form.neverExpires ? null : Number(form.validityYears),
    requiredDocuments: form.requiredDocuments.map((doc) => ({
      key: doc.key.trim(),
      label: { ar: doc.labelAr.trim(), en: doc.labelEn.trim() },
      required: Boolean(doc.required),
      allowedMimeTypes: doc.allowedMimeTypes,
      maxSizeBytes: Math.round(Number(doc.maxSizeMb || 5) * 1048576),
    })),
    formSchema: {
      fields: form.fields.map((field) => {
        const hasHelp = field.helpTextAr && field.helpTextAr.trim() && field.helpTextEn && field.helpTextEn.trim();
        return {
          key: field.key.trim(),
          label: { ar: field.labelAr.trim(), en: field.labelEn.trim() },
          helpText: hasHelp ? { ar: field.helpTextAr.trim(), en: field.helpTextEn.trim() } : null,
          type: field.type,
          required: Boolean(field.required),
          options: field.type === "SELECT" ? field.options.map((opt) => ({ value: opt.value.trim(), label: { ar: opt.labelAr.trim(), en: opt.labelEn.trim() } })) : null,
          validation: buildFieldValidation(field),
        };
      }),
    },
  };
  if (isNew) payload.id = form.id.trim();
  return payload;
}
