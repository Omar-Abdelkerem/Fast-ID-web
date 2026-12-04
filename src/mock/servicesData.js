// servicesData.js: fake published services and admin service definitions for mock mode.
// Used by src/mock/store.js when the app starts in mock or demo mode.

const createdAt = "2026-10-01T09:00:00.000Z";

export const mockServices = [
  {
    id: "national-id",
    name: { ar: "بطاقة الرقم القومي", en: "National ID Card" },
    description: {
      ar: "إصدار أو تجديد أو استخراج بدل فاقد لبطاقة الرقم القومي وتوصيلها حتى باب المنزل.",
      en: "Issue, renew, or replace your Egyptian National ID card with home delivery.",
    },
    category: "IDENTITY",
    fee: { amount: 5000, currency: "EGP" },
    slaDays: 3,
    validityYears: 7,
    requiredDocuments: [
      { key: "personalPhoto", label: { ar: "صورة شخصية حديثة", en: "Recent personal photo" }, required: true, allowedMimeTypes: ["image/jpeg", "image/png"], maxSizeBytes: 2097152 },
      { key: "idProof", label: { ar: "إثبات هوية أو شهادة ميلاد", en: "Identity proof or birth certificate" }, required: true, allowedMimeTypes: ["application/pdf", "image/jpeg"], maxSizeBytes: 5242880 },
    ],
    formSchema: {
      fields: [
        {
          key: "reason",
          label: { ar: "سبب الطلب", en: "Reason for request" },
          helpText: null,
          type: "SELECT",
          required: true,
          options: [
            { value: "FIRST_ISSUE", label: { ar: "إصدار لأول مرة", en: "First issue" } },
            { value: "REPLACEMENT", label: { ar: "بدل فاقد / تالف", en: "Replacement" } },
          ],
          validation: {},
        },
        {
          key: "notes",
          label: { ar: "ملاحظات إضافية", en: "Additional notes" },
          helpText: { ar: "اختياري — بحد أقصى 300 حرف.", en: "Optional — up to 300 characters." },
          type: "TEXTAREA",
          required: false,
          options: null,
          validation: { maxLength: 300 },
        },
      ],
    },
    version: 1,
    publishedAt: createdAt,
  },
  {
    id: "driving-license",
    name: { ar: "رخصة قيادة", en: "Driving License" },
    description: {
      ar: "التقديم على رخصة قيادة خاصة أو دراجة نارية مع التحقق من الشهادة الطبية.",
      en: "Apply for a private car or motorcycle driving license with medical verification.",
    },
    category: "LICENSE",
    fee: { amount: 12000, currency: "EGP" },
    slaDays: 5,
    validityYears: 10,
    requiredDocuments: [
      { key: "personalPhoto", label: { ar: "صورة شخصية", en: "Personal photo" }, required: true, allowedMimeTypes: ["image/jpeg", "image/png"], maxSizeBytes: 2097152 },
      { key: "medicalCertificate", label: { ar: "شهادة الكشف الطبي", en: "Medical certificate" }, required: true, allowedMimeTypes: ["application/pdf", "image/jpeg", "image/png"], maxSizeBytes: 5242880 },
    ],
    formSchema: {
      fields: [
        {
          key: "licenseClass",
          label: { ar: "فئة الرخصة", en: "License class" },
          helpText: null,
          type: "SELECT",
          required: true,
          options: [
            { value: "PRIVATE", label: { ar: "خاصة", en: "Private" } },
            { value: "MOTORCYCLE", label: { ar: "دراجة نارية", en: "Motorcycle" } },
          ],
          validation: {},
        },
        { key: "hasPreviousLicense", label: { ar: "لدي رخصة قيادة سابقة", en: "I hold a previous driving license" }, helpText: null, type: "CHECKBOX", required: false, options: null, validation: {} },
        { key: "previousLicenseNumber", label: { ar: "رقم الرخصة السابقة", en: "Previous license number" }, helpText: { ar: "أرقام فقط إن وجدت.", en: "Digits only, if applicable." }, type: "TEXT", required: false, options: null, validation: { pattern: "^[0-9]+$" } },
      ],
    },
    version: 1,
    publishedAt: createdAt,
  },
  {
    id: "birth-certificate",
    name: { ar: "شهادة ميلاد مميكنة", en: "Digital Birth Certificate" },
    description: {
      ar: "استخراج شهادة ميلاد مميكنة رسمية مجاناً عبر الإنترنت.",
      en: "Request an official digital birth certificate online free of charge.",
    },
    category: "CIVIL_RECORD",
    fee: { amount: 0, currency: "EGP" },
    slaDays: 2,
    validityYears: null,
    requiredDocuments: [
      { key: "parentIdProof", label: { ar: "صورة بطاقة أحد الوالدين", en: "Parent ID proof" }, required: true, allowedMimeTypes: ["application/pdf", "image/jpeg", "image/png"], maxSizeBytes: 5242880 },
    ],
    formSchema: {
      fields: [
        { key: "childName", label: { ar: "اسم الطفل رباعي", en: "Child full name" }, helpText: null, type: "TEXT", required: true, options: null, validation: { minLength: 3, maxLength: 100 } },
        { key: "childBirthDate", label: { ar: "تاريخ ميلاد الطفل", en: "Child birth date" }, helpText: null, type: "DATE", required: true, options: null, validation: {} },
        { key: "hospitalName", label: { ar: "اسم المستشفى", en: "Hospital name" }, helpText: null, type: "TEXT", required: false, options: null, validation: { maxLength: 100 } },
      ],
    },
    version: 1,
    publishedAt: createdAt,
  },
];

export function createInitialAdminServices() {
  return mockServices.map((service) => {
    const draft = {
      name: service.name,
      description: service.description,
      category: service.category,
      fee: service.fee,
      slaDays: service.slaDays,
      validityYears: service.validityYears,
      requiredDocuments: service.requiredDocuments,
      formSchema: service.formSchema,
    };
    return {
      id: service.id,
      availability: "PUBLISHED",
      draft: structuredClone(draft),
      versions: { 1: structuredClone(draft) },
      publishedVersion: service.version,
      publishedAt: service.publishedAt,
      hasUnpublishedChanges: false,
      createdAt: createdAt,
      updatedAt: createdAt,
    };
  });
}
