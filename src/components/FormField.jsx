// FormField.jsx: wraps a form input with its label, optional required star, hint and error message.
// Used across all forms in the app.

export function FormField({ id, label, required, hint, error, children }) {
  return (
    <div>
      {label ? (
        <label htmlFor={id} className="label">
          {label}
          {required ? <span className="ms-1 text-danger" aria-hidden="true">*</span> : null}
        </label>
      ) : null}
      {children}
      {hint && !error ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
      {error ? <p role="alert" className="field-error">{error}</p> : null}
    </div>
  );
}

export default FormField;
