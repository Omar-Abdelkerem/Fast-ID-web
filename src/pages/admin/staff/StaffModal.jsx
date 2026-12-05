// StaffModal.jsx: create or edit an ADMIN or AGENT staff account.
import { useState } from "react";
import { createStaff, updateStaff } from "../../../api/adminPeople";
import FormField from "../../../components/FormField";
import Modal from "../../../components/Modal";
import { useLanguage } from "../../../context/LanguageContext";
import { useToast } from "../../../context/ToastContext";
import { checkPassword, getErrorText, getServerFieldErrors, isValidEmail, isValidFullName, isValidPhone, normalizePhone } from "../../../utils/validators";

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
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    let body = {};
    if (isNew) {
      body = {
        role: form.role,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: normalizePhone(form.phone),
        temporaryPassword: form.temporaryPassword,
      };
      if (form.role === "AGENT") body.governorate = form.governorate;
    } else {
      const cleanName = form.fullName.trim();
      const cleanPhone = normalizePhone(form.phone);
      if (cleanName !== staff.fullName) body.fullName = cleanName;
      if (cleanPhone !== staff.phone) body.phone = cleanPhone;
      if (staff.role === "AGENT" && form.governorate !== (staff.governorate || "")) body.governorate = form.governorate;
      if (form.isActive !== staff.isActive) body.isActive = form.isActive;
      if (Object.keys(body).length === 0) {
        toast.info(t("adminPeople.staff.noChanges"));
        return;
      }
    }

    setIsSaving(true);
    try {
      if (isNew) {
        await createStaff(body);
        toast.success(t("adminPeople.staff.created"));
      } else {
        await updateStaff(staff.id, body);
        toast.success(t("adminPeople.staff.updated"));
      }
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

  const footer = (
    <>
      <button type="button" className="btn-secondary btn-sm" onClick={onClose} disabled={isSaving}>{t("buttons.cancel")}</button>
      <button type="submit" form="staff-form" className="btn-primary btn-sm" disabled={isSaving}>{isSaving ? t("loading") : t("buttons.save")}</button>
    </>
  );

  return (
    <Modal isOpen={true} onClose={onClose} title={isNew ? t("adminPeople.staff.add") : t("adminPeople.edit")} footer={footer}>
      <form id="staff-form" onSubmit={handleFormSubmit} className="space-y-3">
        {isNew ? (
          <FormField id="st-role" label={t("adminPeople.staff.role")} required>
            <select id="st-role" className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="AGENT">{t("adminPeople.roles.AGENT")}</option>
              <option value="ADMIN">{t("adminPeople.roles.ADMIN")}</option>
            </select>
          </FormField>
        ) : null}
        <FormField id="st-name" label={t("adminPeople.staff.fullName")} required error={errors.fullName}>
          <input id="st-name" className="input" value={form.fullName} onChange={(e) => { setForm({ ...form, fullName: e.target.value }); setErrors({ ...errors, fullName: "" }); }} />
        </FormField>
        {isNew ? (
          <FormField id="st-email" label={t("adminPeople.staff.email")} required error={errors.email}>
            <input id="st-email" type="email" dir="ltr" className="input text-start" value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setErrors({ ...errors, email: "" }); }} />
          </FormField>
        ) : null}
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
            <input id="st-pass" dir="ltr" className="input text-start" value={form.temporaryPassword} onChange={(e) => { setForm({ ...form, temporaryPassword: e.target.value }); setErrors({ ...errors, temporaryPassword: "" }); }} />
          </FormField>
        ) : (
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            {t("adminPeople.staff.active")}
          </label>
        )}
      </form>
    </Modal>
  );
}
