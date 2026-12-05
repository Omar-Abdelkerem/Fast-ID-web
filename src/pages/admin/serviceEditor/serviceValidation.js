// serviceValidation.js: default form state, validation and API payload conversion for ServiceEditor.

const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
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
    fields: (draft.formSchema && draft.formSchema.fields ? draft.formSchema.fields : []).map((field) => ({
      key: field.key,
      labelAr: (field.label && field.label.ar) || "",
      labelEn: (field.label && field.label.en) || "",
      helpText: field.helpText || null,
      type: field.type || "TEXT",
      required: Boolean(field.required),
      options: (field.options || []).map((opt) => ({
        value: opt.value,
        labelAr: (opt.label && opt.label.ar) || "",
        labelEn: (opt.label && opt.label.en) || "",
      })),
      validation: field.validation || {},
    })),
  };
}

export function validateServiceForm(form, isNew, t) {
  const errors = {};
  const slug = form.id.trim();
  if (isNew && (slug.length < 3 || slug.length > 60 || !slugPattern.test(slug))) {
    errors.id = t("adminServices.validation.invalidSlug");
  }
  if (!form.nameAr.trim() || !form.nameEn.trim()) errors.name = t("adminServices.validation.required");
  if (!form.descAr.trim() || !form.descEn.trim()) errors.description = t("adminServices.validation.required");
  const fee = Number(form.feeEgp);
  if (isNaN(fee) || fee < 0 || fee > 100000) errors.feeEgp = t("adminServices.validation.feeRange");
  const sla = Number(form.slaDays);
  if (!Number.isInteger(sla) || sla < 1 || sla > 90) errors.slaDays = t("adminServices.validation.intRange");
  if (!form.neverExpires) {
    const years = Number(form.validityYears);
    if (!Number.isInteger(years) || years < 1 || years > 30) errors.validityYears = t("adminServices.validation.intRange");
  }
  for (const doc of form.requiredDocuments) {
    if (!keyPattern.test(doc.key.trim()) || !doc.labelAr.trim() || !doc.labelEn.trim()) {
      errors.documents = t("adminServices.validation.required");
    }
  }
  for (const field of form.fields) {
    if (!keyPattern.test(field.key.trim()) || !field.labelAr.trim() || !field.labelEn.trim()) {
      errors.fields = t("adminServices.validation.required");
    } else if (field.type === "SELECT" && field.options.length < 2) {
      errors.fields = t("adminServices.validation.optionsCount");
    }
  }
  return errors;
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
      fields: form.fields.map((field) => ({
        key: field.key.trim(),
        label: { ar: field.labelAr.trim(), en: field.labelEn.trim() },
        helpText: field.helpText || null,
        type: field.type,
        required: Boolean(field.required),
        options: field.type === "SELECT" ? field.options.map((opt) => ({ value: opt.value.trim(), label: { ar: opt.labelAr.trim(), en: opt.labelEn.trim() } })) : null,
        validation: field.validation || {},
      })),
    },
  };
  if (isNew) payload.id = form.id.trim();
  return payload;
}
