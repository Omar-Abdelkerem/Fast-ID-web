# Migration Notes & Teammate Rebase Guide (`MIGRATION_NOTES.md`)

This document helps teammates rebase open branches onto `refactor/simple-structure` and explains where every piece of code moved.

## 1. Old Path → New Path Mapping

| Old location | New location | Notes |
|---|---|---|
| `src/lib/api.js` | `src/api/client.js` | Single axios instance + interceptor returning `{ success, data, meta }` or rejecting `{ code, field, details, status, retryAfter }` |
| `src/lib/auth.jsx` | `src/context/AuthContext.jsx`, `src/components/ProtectedRoute.jsx`, `src/utils/roles.js` | Split into 3 clear single-purpose files |
| `src/lib/format.js` | `src/utils/format.js` | Same `formatDate`, `formatDateTime`, `formatMoney`, `maskNationalId` |
| `src/lib/errors.js` | `src/utils/validators.js` + `src/components/ErrorMessage.jsx` | Use `t("errors." + error.code)` and `getServerFieldErrors(error)` |
| `src/i18n/*` + `src/features/*/locales/*.json` | `src/context/LanguageContext.jsx` + `src/locales/{ar,en}.js` | Flat key dictionaries; `npm run check:i18n` runs `scripts/checkLocales.mjs` |
| `src/mocks/*` + `src/features/*/mocks.js` | `src/mock/{store,fixtures,servicesData,seedData,*Mock}.js` + `src/mock/DevRoleBar.jsx` | Plain JS mock switch (`if (useMocks)` inside `src/api/*.js`); MSW removed |
| `src/components/ToastProvider.jsx` | `src/context/ToastContext.jsx` | Exported as `ToastProvider` and `useToast()` |
| `src/components/ErrorState.jsx` | `src/components/ErrorMessage.jsx` | Props: `{ code, onRetry }` |
| `src/components/LanguageSwitcher.jsx` | `src/components/LanguageToggle.jsx` | Uses `useLanguage().toggleLanguage` |
| `src/components/ThemeSwitcher.jsx` | `src/components/ThemeToggle.jsx` | Toggles `html.dark` + `localStorage.theme` |
| `src/components/index.js`, `src/layouts/index.js` | **Deleted** | Import directly via relative paths (`../../components/Spinner`) |
| `src/layouts/SidebarShell.jsx`, `navRegistry.js`, `SharedLayout.jsx`, `Optional*.jsx` | `src/layouts/{CitizenLayout,AdminLayout,AgentLayout,PublicLayout,RoleLayout}.jsx` | Explicit `<NavLink>` lists, zero `import.meta.glob` |
| `src/features/catalog/**` | `src/pages/public/{Landing,Services,ServiceDetail,ServiceCard}.jsx` + `src/api/services.js` | Filters moved to `useState` |
| `src/features/verify/**` | `src/pages/public/{Verify,VerifyResult}.jsx` + `src/api/verify.js` + `src/components/QrScannerBox.jsx` | Includes camera QR scanner |
| `src/features/auth/**` | `src/pages/public/{Login,Register,ForgotPassword,ResetPassword,AuthCard}.jsx`, `src/pages/shared/{Profile,ChangePassword}.jsx`, `src/api/auth.js`, `src/utils/{validators,nationalId}.js` | Controlled inputs, no RHF/Zod |
| `src/features/applications/**` | `src/pages/citizen/{Applications,ApplicationDetail}.jsx` + `applicationDetail/*` + `src/api/applications.js` | 30s live polling preserved |
| `src/features/apply/**` | `src/pages/citizen/Apply.jsx` + `apply/*` + `src/api/applications.js` | No `forwardRef`, no `zod` |
| `src/features/credentials/**` | `src/pages/citizen/Credentials.jsx` + `credentials/CredentialCard.jsx` + `src/api/credentials.js` + `src/components/QrCodeBox.jsx` | QR quiet zone preserved |
| `src/features/admin-dashboard/**` | `src/pages/admin/{Dashboard,Settings}.jsx` + `src/api/{adminStats,settings}.js` | 60s refresh preserved |
| `src/features/admin-review/**` | `src/pages/admin/{ReviewQueue,ReviewDetail}.jsx` + `reviewQueue/*`, `reviewDetail/*` + `src/api/adminApplications.js` | CSV export uses `src/utils/download.js` |
| `src/features/admin-services/**` | `src/pages/admin/{ServicesList,ServiceEditor}.jsx` + `serviceEditor/*` + `src/api/adminServices.js` | Plain JS validation replaces 302-line Zod schema |
| `src/features/admin-deliveries/**` | `src/pages/admin/Deliveries.jsx` + `deliveries/*` + `src/api/adminDeliveries.js` | Detail modal + assign modal |
| `src/features/admin-people/**` | `src/pages/admin/{Staff,Citizens}.jsx` + `staff/StaffModal.jsx` + `src/api/adminPeople.js` | Accessible switch + confirm dialog |
| `src/features/audit-logs/**` | `src/pages/admin/AuditLogs.jsx` + `auditLogs/AuditFilters.jsx` + `src/api/auditLogs.js` | Expandable metadata rows |
| `src/features/agent/**` | `src/pages/agent/{MyDeliveries,DeliveryDetail}.jsx` + `deliveryDetail/*` + `src/api/agentDeliveries.js` | 6-digit code + 5-try lock |
| `src/features/notifications/**` | `src/pages/shared/Notifications.jsx` + `src/components/{NotificationBell,NotificationDropdown}.jsx` + `src/api/notifications.js` | SSE + 30s polling fallback |
| `src/pages/DevLoginPage.jsx`, `src/components/DevUiPage.jsx` | **Deleted** | Use `src/mock/DevRoleBar.jsx` in mock/demo mode |

## 2. Rules for Adding New Work After Rebasing
1. **Where to add a page:** `src/pages/{public|citizen|admin|agent|shared}/PageName.jsx` (keep `<= 150` lines; split helpers into a sibling lowercase folder).
2. **Where to add a route:** Add one `<Route>` line in `src/App.jsx` inside the matching Shell.
3. **Where to add a translation:** Add identical keys to both `src/locales/ar.js` and `src/locales/en.js`, then run `npm run check:i18n`.
4. **Where to add an API call:** Add a plain function in `src/api/<domain>.js` (never import `axios` inside a page).
5. **Imports:** Always use relative paths (`../../components/Spinner`), never `@/` aliases or `index.js` barrels.
6. **Do not re-introduce** React Query, React Hook Form, Zod, i18next, MSW, `useMemo`, `useCallback`, `forwardRef`, or `import.meta.glob`.
