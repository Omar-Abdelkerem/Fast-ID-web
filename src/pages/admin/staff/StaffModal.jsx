// StaffModal.jsx: create or edit an ADMIN or AGENT account (with temporary password on creation).
// Used only by src/pages/admin/Staff.jsx.
import { useState } from "react";
import { createStaff, updateStaff } from "../../../api/adminPeople";
import FormField from "../../../components/FormField";
import Modal from "../../../components/Modal";
import { useLanguage } from "../../../context/LanguageContext";
import { useToast } from "../../../context/ToastContext";
import { checkPassword, getErrorText, getServerFieldErrors, isValidEmail, isValidFullName, isValidPhone, normalizePhone } from "../../../utils/validators";

function generateTempPassword() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const all = letters + digits + "!@#$%";
  const bytes = new Uint32Array(12);
  window.crypto.getRandomValues(bytes);
  // Guarantee at least one letter and one digit to match the contract password rule.
  let result = letters[bytes[0] % letters.length] + digits[bytes[1] % digits.length];
  for (let i = 2; i < 12; i = i + 1) {
    result = result + all[bytes[i] % all.length];
  }
  return result;
}

export default function StaffModal({ staff, governorates, onClose, onSaved }) {
  const isNew = !staff;
  const { t, localize } = useLanguage();
  const toast = useToast();

  const [form, setForm] = useState({
    role: staff ? staff.role : "AGENT",
    fullName: staff ? staff.fullName : "",
    email: staff ? staff.email : "",
    phone: staff ? staff.phone : "",
    governorate: (staff && staff.governorate) || "",
    temporaryPassword: "",
    isActive: staff ? staff.isActive : true,
  });
  const [errors, setErrors] = useState({});
  const [needsDeactivateConfirm, setNeedsDeactivateConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  function validateForm() {
    const found = {};
    if (!isValidFullName(form.fullName)) found.fullName = t("auth.validation.fullName");
    if (isNew && !isValidEmail(form.email)) found.email = t("auth.validation.email");
    if (!isValidPhone(form.phone)) found.phone = t("auth.validation.phone");
    if (form.role === "AGENT" && !form.governorate) found.governorate = t("errors.REQUIRED");
    if (isNew) {
      const passProblem = checkPassword(form.temporaryPassword, form.email);
      if (passProblem) found.temporaryPassword = t("auth.validation." + passProblem);
    }
    return found;
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    const found = validateForm();
    if (Object.keys(found).length > 0) { setErrors(found); return; }

    if (!isNew) {
      const cleanName = form.fullName.trim();
      const cleanPhone = normalizePhone(form.phone);
      const body = {};
      if (cleanName !== staff.fullName) body.fullName = cleanName;
      if (cleanPhone !== staff.phone) body.phone = cleanPhone;
      if (staff.role === "AGENT" && form.governorate !== (staff.governorate || "")) body.governorate = form.governorate;
      if (form.isActive !== staff.isActive) body.isActive = form.isActive;
      if (Object.keys(body).length === 0) {
        toast.info(t("adminPeople.staff.noChanges"));
        return;
      }
      if (staff.isActive && !form.isActive && !needsDeactivateConfirm) {
        setNeedsDeactivateConfirm(true);
        return;
      }
      setIsSaving(true);
      try {
        await updateStaff(staff.id, body);
        toast.success(t("adminPeople.staff.updated"));
        onSaved();
      } catch (error) {
        const serverFields = getServerFieldErrors(error);
        const mapped = {};
        for (const [key, code] of Object.entries(serverFields)) mapped[key] = getErrorText(code, t, "adminPeople.errors.");
        if (Object.keys(mapped).length > 0) setErrors(mapped);
        toast.error(getErrorText(error.code, t, "adminPeople.errors."));
      }
      setIsSaving(false);
      return;
    }

    setIsSaving(true);
    try {
      const body = { role: form.role, fullName: form.fullName.trim(), email: form.email.trim(), phone: normalizePhone(form.phone), temporaryPassword: form.temporaryPassword };
      if (form.role === "AGENT") body.governorate = form.governorate;
      await createStaff(body);
      toast.success(t("adminPeople.staff.created"));
      onSaved();
    } catch (error) {
      const serverFields = getServerFieldErrors(error);
      const mapped = {};
      for (const [key, code] of Object.entries(serverFields)) mapped[key] = getErrorText(code, t, "adminPeople.errors.");
      if (Object.keys(mapped).length > 0) setErrors(mapped);
      toast.error(getErrorText(error.code, t, "adminPeople.errors."));
    }
    setIsSaving(false);
  }

  const submitLabel = needsDeactivateConfirm ? t("adminPeople.staff.confirmDeactivate") : t("buttons.save");
  const footer = (
    <>
      <button type="button" className="btn-secondary btn-sm" onClick={onClose} disabled={isSaving}>{t("buttons.cancel")}</button>
      <button type="submit" form="staff-form" className={needsDeactivateConfirm ? "btn-danger btn-sm" : "btn-primary btn-sm"} disabled={isSaving}>
        {isSaving ? t("loading") : submitLabel}
      </button>
    </>
  );

  return (
    <Modal isOpen={true} onClose={onClose} title={isNew ? t("adminPeople.staff.add") : t("adminPeople.edit")} footer={footer}>
      <form id="staff-form" onSubmit={handleFormSubmit} className="space-y-3">
        <FormField id="st-role" label={t("adminPeople.staff.role")} required={isNew}>
          <select id="st-role" className="select" value={form.role} disabled={!isNew} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="AGENT">{t("adminPeople.roles.AGENT")}</option>
            <option value="ADMIN">{t("adminPeople.roles.ADMIN")}</option>
          </select>
        </FormField>
        <FormField id="st-name" label={t("adminPeople.staff.fullName")} required error={errors.fullName}>
          <input id="st-name" className="input" value={form.fullName} onChange={(e) => { setForm({ ...form, fullName: e.target.value }); setErrors({ ...errors, fullName: "" }); }} />
        </FormField>
        <FormField id="st-email" label={t("adminPeople.staff.email")} required={isNew} error={errors.email}>
          <input id="st-email" type="email" dir="ltr" className="input text-start" value={form.email} disabled={!isNew} onChange={(e) => { setForm({ ...form, email: e.target.value }); setErrors({ ...errors, email: "" }); }} />
        </FormField>
        <FormField id="st-phone" label={t("adminPeople.staff.phone")} required error={errors.phone}>
          <input id="st-phone" type="tel" dir="ltr" className="input text-start" value={form.phone} onChange={(e) => { setForm({ ...form, phone: e.target.value }); setErrors({ ...errors, phone: "" }); }} />
        </FormField>
        {form.role === "AGENT" ? (
          <FormField id="st-gov" label={t("adminPeople.staff.governorate")} required error={errors.governorate}>
            <select id="st-gov" className="select" value={form.governorate} onChange={(e) => { setForm({ ...form, governorate: e.target.value }); setErrors({ ...errors, governorate: "" }); }}>
              <option value="">{t("adminPeople.staff.pickGovernorate")}</option>
              {governorates.map((gov) => <option key={gov.code} value={gov.code}>{localize(gov.name)}</option>)}
            </select>
          </FormField>
        ) : null}
        {isNew ? (
          <FormField id="st-pass" label={t("adminPeople.staff.temporaryPassword")} required hint={t("adminPeople.staff.shownOnce")} error={errors.temporaryPassword}>
            <div className="flex gap-2">
              <input id="st-pass" dir="ltr" className="input text-start font-mono" value={form.temporaryPassword} onChange={(e) => { setForm({ ...form, temporaryPassword: e.target.value }); setErrors({ ...errors, temporaryPassword: "" }); }} />
              <button type="button" className="btn-secondary btn-sm shrink-0" onClick={() => { setForm({ ...form, temporaryPassword: generateTempPassword() }); setErrors({ ...errors, temporaryPassword: "" }); }}>
                {t("adminPeople.staff.generate")}
              </button>
            </div>
          </FormField>
        ) : (
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={form.isActive} onChange={(e) => { setForm({ ...form, isActive: e.target.checked }); setNeedsDeactivateConfirm(false); }} />
              {t("adminPeople.staff.active")}
            </label>
            {needsDeactivateConfirm ? (
              <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs font-semibold text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]">
                {t("adminPeople.staff.deactivateWarning")}
              </p>
            ) : null}
          </div>
        )}
      </form>
    </Modal>
  );
}
