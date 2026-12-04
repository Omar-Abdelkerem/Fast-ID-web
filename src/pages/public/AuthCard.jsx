// AuthCard.jsx: centered card wrapper used by Login, Register, ForgotPassword and ResetPassword.
// Keeps all 4 auth screens looking consistent.

export default function AuthCard({ title, subtitle, footer, children }) {
  return (
    <div className="mx-auto max-w-md">
      <div className="card space-y-5">
        <div>
          <h1 className="page-title">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
        </div>
        {children}
      </div>
      {footer ? <p className="mt-4 text-center text-sm text-muted">{footer}</p> : null}
    </div>
  );
}
