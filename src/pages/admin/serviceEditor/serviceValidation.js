// serviceValidation.js: default form state, plain validation and payload conversion for ServiceEditor.
// Replaces the old 302-line Zod schema with plain JS functions.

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
      type: field.type || "TEXT",
      required: Boolean(field.required),
      options: (field.options || []).map((opt) => ({
        value: opt.value,
        labelAr: (opt.label && opt.label.ar) || "",
        labelEn: (opt.label && opt.label.en) || "",
      })),
    })),
  };
}

export function validateServiceForm(form, isNew, t) {
  const errors = {};
  if (isNew && !/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(form.id.trim())) {
    errors.id = t("adminServices.editor.idHint");
  }
  if (!form.nameAr.trim() || !form.nameEn.trim()) errors.name = t("errors.REQUIRED");
  if (!form.descAr.trim() || !form.descEn.trim()) errors.description = t("errors.REQUIRED");
  const fee = Number(form.feeEgp);
  if (isNaN(fee) || fee < 0) errors.feeEgp = t("adminServices.editor.feeHint");
  const sla = Number(form.slaDays);
  if (!Number.isInteger(sla) || sla < 1 || sla > 365) errors.slaDays = t("errors.INVALID_VALUE");
  if (!form.neverExpires) {
    const years = Number(form.validityYears);
    if (!Number.isInteger(years) || years < 1 || years > 50) errors.validityYears = t("errors.INVALID_VALUE");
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
        helpText: null,
        type: field.type,
        required: Boolean(field.required),
        options: field.type === "SELECT" ? field.options.map((opt) => ({ value: opt.value.trim(), label: { ar: opt.labelAr.trim(), en: opt.labelEn.trim() } })) : null,
        validation: {},
      })),
    },
  };
  if (isNew) payload.id = form.id.trim();
  return payload;
}
