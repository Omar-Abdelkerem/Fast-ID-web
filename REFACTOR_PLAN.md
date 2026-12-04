# Fast ID Web — Simplification & Flat Restructure Plan (`REFACTOR_PLAN.md`)

**Project:** `Fast-ID-web` (`d:\Deployed\FASTID_DEPI\Fast-ID-web`)  
**API Contract Authority:** `docs/Fast_ID_API_Contract.md` (`v1.0.3-mvp`, 2026-11-21)  
**Target Audience:** Beginner React students who know **only** `useState`, `useEffect`, `useContext`, props, `axios`, and `react-router-dom` v6 — with **100% preserved behaviour, styling (`KEEP_STYLING: yes`), dark mode, Arabic RTL / English LTR, accessibility, and contract compliance**.

---

## Session 2 review — corrections that OVERRIDE the rest of this file

This plan was written by the interrupted swarm run. It was re-checked in session 2 against the code and the main prompt.
The folder tree (§1), endpoint map (§1.2), file mapping (§2) and migration order are accepted. Where anything below
conflicts with this box, **this box wins**:

1. **No swarm.** `SWARM: no`. One agent migrates page by page (§4 "Phase 3 swarm plan" is cancelled; the folder split stays only as the order of work: public → citizen → admin → agent → shared).
2. **Data loading = main prompt recipe 5.2**, not "Recipe A": an `async function loadX()` with `try/catch`, called from `useEffect` and again after every change. No `.then/.catch/.finally` chains, no `reloadKey` counter. A plain `let ignore` flag is not used.
3. **API client = main prompt recipe 5.1**: one axios instance, one response interceptor that returns `response.data` (the whole `{ success, data, meta }` envelope) and rejects with a plain object `{ code, field, details, status, retryAfter }`. No `ApiError` class, no handler registry, no `apiGet/apiPost` wrappers. The interceptor calls simple handlers set by `AuthContext` for `UNAUTHENTICATED`, `PASSWORD_CHANGE_REQUIRED`, `ACCOUNT_DISABLED`, `RATE_LIMITED` (one `if` each). Pages read `result.data` / `result.meta`.
4. **Bodyless writes** still send `{}` (contract §0.2); query arrays are joined with `,` by the caller (`status: selected.join(",")`) and empty values are left out by the caller — no custom params serializer.
5. **Downloads**: `api/*.js` functions call `apiClient.get(url, { responseType: "blob" })`; blob error bodies are turned back into the error object inside `utils/download.js` (one short commented function). Filename parsing stays there with a comment explaining each regex.
6. **Translations = main prompt recipe 5.5**: `t(key)` returns `translations[language][key]` or the key. Values are inserted with `t("x").replace("{name}", value)`. No regex-callback `translate()` and no `??` fallback chains. `localize(value)` stays (API objects `{ ar, en }`), exported from `LanguageContext` as a plain function of the current language.
7. **Forms**: up to 8 fields → one `useState` per field (recipe 5.3). Bigger forms → one `form` object with a standard `handleInputChange(event)` that uses `event.target.name`. Errors are one `errors` object; server `field`/`details` are copied in by one short loop.
8. **Role mismatch** keeps today's behaviour: `ProtectedRoute` renders `<Forbidden />` inside the user's own layout in place (URL does not change). A plain `/forbidden` route is also added.
9. **`RootErrorBoundary` stays** (the one allowed class component, main prompt §1.3). It moves to `src/components/RootErrorBoundary.jsx`.
10. **Notification sync** between the bell and the pages: a browser `CustomEvent("fastid:notifications-changed")` is accepted (plain DOM API, commented), because a 4th context is not allowed.
11. **Lost React Query extras (accepted, recorded)**: automatic refetch on window focus, 30 s stale cache and automatic retries are dropped. Pages reload when opened and after each action. Filters no longer survive a page refresh (filters live in `useState`, main prompt §6).
12. **Dev-only pages** `DevUiPage` and `DevLoginPage` are deleted; mock mode keeps `mock/DevRoleBar.jsx`.

---

## 0. Non-Negotiable Simplicity Rules & Hard Budgets

Every target file created in Phases 2–5 must obey these rules without exception:

1. **Allowed React & Runtime Primitives Only:** `useState`, `useEffect`, `useContext`, `useRef` (only for DOM focus / click-outside / intervals), props, `axios`, `react-router-dom` (`Routes`, `Route`, `Link`, `NavLink`, `Navigate`, `useNavigate`, `useParams`, `useLocation`, and `useSearchParams` strictly for the 3 allowed URL parameters), `qrcode.react`, and `html5-qrcode`.
2. **Zero Forbidden Libraries:** Remove `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers`, `zod`, `i18next`, `react-i18next`, and `msw`.
3. **Zero Magic Mechanisms:**
   - Zero `import.meta.glob` (no auto-discovered routes, nav registries, locale namespaces, or mock handlers).
   - Zero barrel `index.js` files anywhere in `src/`.
   - Zero `@/` path aliases in target code — all imports use plain relative paths (`../`, `../../`).
   - Zero class components (`RootErrorBoundary` removed).
   - Zero `useMemo`, `useCallback`, `forwardRef`, or `useImperativeHandle`.
   - Zero custom hooks except the **3 context hooks** (`useAuth`, `useLanguage`, `useToast`).
4. **3 Contexts Maximum:** `src/context/AuthContext.jsx`, `src/context/LanguageContext.jsx`, and `src/context/ToastContext.jsx`. Dark mode uses `localStorage.theme` + `document.documentElement.classList` directly without a 4th Context.
5. **Hard Complexity Budgets (Enforced by Verifier):**
   - Component / page / utility / API file length: **`<= 150` lines** (static translation dictionaries `src/locales/ar.js` and `src/locales/en.js` are flat data tables).
   - Function length: **`<= 40` lines**.
   - JSX nesting depth: **`<= 5` levels**.
   - Component props: **`<= 6` props**.
   - `useState` calls per component: **`<= 8`**.
   - `useEffect` calls per component: **`<= 3`**.
   - Imports per file: **`<= 12`** (`App.jsx` route table is the sole explicit wiring file).
   - `if` / loop nesting depth: **`<= 3`**.

---

## 1. Target Flat Folder Tree (`src/` & Scripts)

```text
Fast-ID-web/
├── index.html                           # Keeps Cairo/Readex Pro/Material Icons + pre-paint localStorage.theme script
├── package.json                         # 6 runtime deps + 13 devDeps (7 forbidden libraries uninstalled in Phase 4)
├── vite.config.js                       # Plain React plugin + optional /api dev proxy (no @/ alias after Phase 4)
├── tailwind.config.js                   # Unchanged Navy (#232963) & Royal Blue (#4966F0) palette + darkMode: "class"
├── postcss.config.js                    # Unchanged Tailwind + Autoprefixer
├── eslint.config.js                     # Flat ESLint 9 config (public/mockServiceWorker.js ignore removed in Phase 4)
├── scripts/
│   ├── checkLocales.mjs                 # Verifies ar.js & en.js flat key parity, non-empty strings, & {var} placeholders
│   └── copy-404.mjs                     # Unchanged SPA 404 fallback copy for static demo hosting
└── src/
    ├── main.jsx                         # Renders StrictMode > LanguageProvider > ToastProvider > BrowserRouter > AuthProvider > App
    ├── App.jsx                          # Explicit <Routes> list for all 29 route paths + /forbidden + * (zero import.meta.glob)
    │
    ├── styles/
    │   ├── index.css                    # Tailwind layers + .btn, .input, .select, .textarea, .card, .badge, .table, .ltr-value
    │   └── fid-dark.css                 # Dark-mode surface/text rules preserved from existing styles
    │
    ├── locales/
    │   ├── ar.js                        # Plain flat JS object: export default { "common.app.name": "Fast ID", ... }
    │   └── en.js                        # Plain flat JS object with 100% identical keys to ar.js
    │
    ├── context/                         # ONLY the 3 allowed React Contexts (each <= 150 lines)
    │   ├── AuthContext.jsx              # Session bootstrap (GET /auth/me), login, register, logout, refreshUser, global API error handlers
    │   ├── LanguageContext.jsx          # lang ("ar"|"en"), isRtl, setLanguage, toggleLanguage, t(key, vars), localize(obj)
    │   └── ToastContext.jsx             # Toast stack UI + useToast() -> { success, error, info } with 5s auto-dismiss
    │
    ├── api/                             # Thin Axios modules; every function checks `if (useMocks)` first (each <= 150 lines)
    │   ├── client.js                    # Axios instance (withCredentials: true), ApiError, global error hooks, get/post/patch/delete/upload/download
    │   ├── auth.js                      # §1.1–1.8: register, login, getMe, updateProfile, logout, changePassword, forgotPassword, resetPassword
    │   ├── reference.js                 # §2.1, §2.3: getGovernorates, getHealth
    │   ├── settings.js                  # §2.2, §10.8: getSettings (public), updateSettings (admin)
    │   ├── services.js                  # §3.1–3.2: getServices, getService
    │   ├── applications.js              # §4.1–4.11: create/list/get/patch/delete draft, mock pay, submit, cancel, upload/download/delete attachment
    │   ├── credentials.js               # §5.1–5.2: getCredentials, getCredential
    │   ├── verify.js                    # §5.3: verifyCredential(qrToken)
    │   ├── notifications.js             # §6.1–6.4, §6.6: getNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead, getNotificationsStreamUrl
    │   ├── adminApplications.js         # §7.1–7.7: getAdminApplications, exportAdminApplications, getAdminApplication, startReview, approve, reject, revokeCredential
    │   ├── adminServices.js             # §8.1–8.8: getAdminServices, getAdminService, getAdminServiceVersion, create/update/publish/unpublish/delete
    │   ├── adminDeliveries.js           # §9.1–9.3: getAdminDeliveries, getAdminDelivery, assignAdminDelivery
    │   ├── agentDeliveries.js           # §9.4–9.8: getAgentDeliveries, getAgentDelivery, startAgentDelivery, confirmAgentDelivery, failAgentDelivery
    │   ├── adminPeople.js               # §10.1–10.5: createStaff, getStaff, updateStaff, getCitizens, setCitizenActive
    │   ├── auditLogs.js                 # §10.6: getAuditLogs
    │   └── adminStats.js                # §10.7: getAdminStats
    │
    ├── utils/                           # Pure JS helpers used across 3+ files (no React hooks, each <= 150 lines)
    │   ├── format.js                    # formatDate, formatDateTime (Africa/Cairo), formatMoney, formatFee, maskNationalId
    │   ├── validators.js                # isValidEmail, normalizePhone, isValidPhone, isValidFullName, checkPassword, getErrorText, extractFieldErrors
    │   ├── nationalId.js                # parseNationalId / validateNationalId (Contract §1.1 14-digit century, date, 27 gov codes, gender)
    │   ├── roles.js                     # ROLES, getRoleHome, resolveRedirect (open-redirect-safe), getNotificationTarget
    │   └── download.js                  # parseContentDispositionFilename (RFC 5987 UTF-8), saveBlobToDisk, openBlobInNewTab
    │
    ├── components/                      # Reusable UI building blocks & thin feature wrappers (NO index.js barrel! Each <= 150 lines)
    │   ├── BrandLogo.jsx                # Fast [ID] wordmark (light/dark variants)
    │   ├── Spinner.jsx                  # Accessible loading spinner (sm/md/lg)
    │   ├── ErrorMessage.jsx             # Alert banner translating ApiError.code via t() + optional Retry button
    │   ├── EmptyState.jsx               # Centered empty card with title, text, and optional action
    │   ├── PageHeader.jsx               # Page h1 + subtitle + action slot
    │   ├── Pagination.jsx               # Accessible page window buttons consuming contract meta { page, totalPages, total }
    │   ├── StatusBadge.jsx              # WCAG AA status pill for application, delivery, credential, payment, and service availability
    │   ├── Modal.jsx                    # Accessible dialog with Escape, backdrop close, and Tab focus trap
    │   ├── ConfirmDialog.jsx            # Confirmation Modal wrapper with loading state
    │   ├── FormField.jsx                # Label + required asterisk + input slot + hint + error alert
    │   ├── PasswordInput.jsx            # Controlled password input with show/hide toggle (used in Login, Register, Reset, ChangePassword)
    │   ├── ProtectedRoute.jsx           # Auth + mustChangePassword + role guard rendering <Forbidden /> inside RoleLayout on mismatch
    │   ├── NotificationBell.jsx         # Header bell: unread count, latest-5 dropdown, SSE stream (/notifications/stream) + 30s polling fallback
    │   ├── QrCodeBox.jsx                # Thin wrapper over qrcode.react QRCodeSVG with white quiet zone for dark-mode scanning
    │   ├── QrScannerBox.jsx             # Thin wrapper over html5-qrcode camera scanner with start/stop & unmount cleanup
    │   ├── ThemeToggle.jsx              # Dark/light button reading/writing localStorage.theme & html.dark class directly
    │   └── LanguageToggle.jsx           # AR/EN switch button calling useLanguage().toggleLanguage()
    │
    ├── layouts/                         # Explicit navigation shells (each <= 150 lines)
    │   ├── PublicLayout.jsx             # Public header, GET /settings dismissible announcement banner, main, support footer, DevRoleBar
    │   ├── CitizenLayout.jsx            # Navy sidebar + mobile drawer with explicit Citizen NavLinks, header controls, forced-password banner
    │   ├── AdminLayout.jsx              # Navy sidebar + mobile drawer with explicit Admin NavLinks, header controls, forced-password banner
    │   ├── AgentLayout.jsx              # Mobile-first top header + bottom tab bar (/agent/deliveries, /notifications, /profile)
    │   └── RoleLayout.jsx               # Tiny 18-line role switch picking AdminLayout, AgentLayout, or CitizenLayout for shared routes
    │
    ├── mock/                            # Plain JS in-memory mock layer (NO MSW, NO service worker; each file <= 150 lines)
    │   ├── store.js                     # useMocks flag, in-memory db, nextId, active mock user/role (localStorage.mockRole), paginateItems, mockApiError
    │   ├── fixtures.js                  # mockUsers (CITIZEN, ADMIN, AGENT), otherAgents, 27 mockGovernorates, mockSettings, base services
    │   ├── seedData.js                  # Seeded applications, credentials, deliveries, notifications, and auditLogs across all statuses
    │   ├── authMock.js                  # Mock handlers for src/api/auth.js
    │   ├── catalogMock.js               # Mock handlers for src/api/services.js, reference.js, settings.js (GET), verify.js
    │   ├── applicationsMock.js          # Mock handlers for src/api/applications.js & credentials.js
    │   ├── notificationsMock.js         # Mock handlers for src/api/notifications.js
    │   ├── adminReviewMock.js           # Mock handlers for src/api/adminApplications.js (including UTF-8 BOM CSV Blob export)
    │   ├── adminServicesMock.js         # Mock handlers for src/api/adminServices.js
    │   ├── deliveriesMock.js            # Mock handlers for src/api/adminDeliveries.js & agentDeliveries.js (including 5-try code lock)
    │   ├── adminOpsMock.js              # Mock handlers for src/api/adminPeople.js, auditLogs.js, adminStats.js, settings.js (PATCH)
    │   └── DevRoleBar.jsx               # Dev/demo footer switcher (CITIZEN / ADMIN / AGENT / Logout) rendered when useMocks is true
    │
    └── pages/                           # Every page & co-located page-part file strictly <= 150 lines
        ├── NotFound.jsx                 # 404 fallback page (wrapped in RoleLayout when signed in, PublicLayout when anonymous)
        ├── Forbidden.jsx                # 403 role-mismatch fallback page
        │
        ├── public/                      # Worker 1 slice (9 routes)
        │   ├── Landing.jsx              # /
        │   ├── Services.jsx             # /services
        │   ├── ServiceCard.jsx          # Co-located card shared by Landing.jsx & Services.jsx
        │   ├── ServiceDetail.jsx        # /services/:serviceId
        │   ├── Login.jsx                # /login (preserves ?from= redirect & mustChangePassword redirect)
        │   ├── Register.jsx             # /register (live National ID birthDate/gender preview + contract validation)
        │   ├── ForgotPassword.jsx       # /forgot-password
        │   ├── ResetPassword.jsx        # /reset-password (preserves ?token= query param)
        │   ├── Verify.jsx               # /verify (paste URL/token + optional QrScannerBox camera scan)
        │   └── VerifyResult.jsx         # /verify/:qrToken (ACTIVE / REVOKED / EXPIRED display)
        │
        ├── citizen/                     # Worker 2 slice (4 routes)
        │   ├── Applications.jsx         # /applications
        │   ├── ApplicationDetail.jsx    # /applications/:applicationId (30s interval refresh on live statuses)
        │   ├── applicationDetail/
        │   │   ├── StatusTimeline.jsx
        │   │   ├── DeliveryTrackingCard.jsx
        │   │   ├── SubmittedSummary.jsx
        │   │   └── CancelApplicationModal.jsx
        │   ├── Apply.jsx                # /apply/:serviceId (draft resume/create + 4-step state machine)
        │   ├── apply/
        │   │   ├── WizardStepper.jsx
        │   │   ├── StepDetails.jsx
        │   │   ├── validateStepDetails.js
        │   │   ├── StepDocuments.jsx
        │   │   ├── StepAddress.jsx
        │   │   └── StepReview.jsx
        │   ├── Credentials.jsx          # /credentials
        │   └── credentials/
        │       └── CredentialCard.jsx
        │
        ├── admin/                       # Worker 3 (Part A) & Worker 4 (Part B) slices (11 route paths)
        │   ├── Dashboard.jsx            # /admin (Part A)
        │   ├── ReviewQueue.jsx          # /admin/applications (Part A)
        │   ├── reviewQueue/
        │   │   └── QueueFilters.jsx
        │   ├── ReviewDetail.jsx         # /admin/applications/:applicationId (Part A)
        │   ├── reviewDetail/
        │   │   ├── ApplicationSections.jsx
        │   │   └── DecisionModals.jsx
        │   ├── ServicesList.jsx         # /admin/services (Part A)
        │   ├── ServiceEditor.jsx        # /admin/services/new & /admin/services/:serviceId (Part A)
        │   ├── serviceEditor/
        │   │   ├── serviceValidation.js
        │   │   ├── BasicsSection.jsx
        │   │   ├── DocumentsSection.jsx
        │   │   ├── FieldsSection.jsx
        │   │   └── VersionsDrawer.jsx
        │   ├── Deliveries.jsx           # /admin/deliveries (Part B)
        │   ├── deliveries/
        │   │   ├── DeliveryPanel.jsx
        │   │   └── AssignModal.jsx
        │   ├── Staff.jsx                # /admin/staff (Part B)
        │   ├── staff/
        │   │   └── StaffModal.jsx
        │   ├── Citizens.jsx             # /admin/citizens (Part B)
        │   ├── AuditLogs.jsx            # /admin/audit-logs (Part B)
        │   ├── auditLogs/
        │   │   └── AuditFilters.jsx
        │   └── Settings.jsx             # /admin/settings (Part B)
        │
        ├── agent/                       # Worker 4 slice (2 routes)
        │   ├── MyDeliveries.jsx         # /agent/deliveries
        │   ├── DeliveryDetail.jsx       # /agent/deliveries/:deliveryId
        │   └── deliveryDetail/
        │       ├── CodeEntry.jsx
        │       └── FailForm.jsx
        │
        └── shared/                      # Worker 4 slice (3 routes, rendered inside RoleLayout)
            ├── Profile.jsx              # /profile
            ├── ChangePassword.jsx       # /change-password
            └── Notifications.jsx        # /notifications
```

### 1.1 How Shared Routes Pick the Logged-In User's Layout Simply (`RoleLayout.jsx`)

Instead of dynamic route registries or wrapper factories, `src/layouts/RoleLayout.jsx` is a plain 18-line component:

```jsx
import { useAuth } from "../context/AuthContext.jsx";
import { AdminLayout } from "./AdminLayout.jsx";
import { AgentLayout } from "./AgentLayout.jsx";
import { CitizenLayout } from "./CitizenLayout.jsx";

export function RoleLayout({ children }) {
  const { user } = useAuth();
  if (user?.role === "ADMIN") return <AdminLayout>{children}</AdminLayout>;
  if (user?.role === "AGENT") return <AgentLayout>{children}</AgentLayout>;
  return <CitizenLayout>{children}</CitizenLayout>;
}
```

In `src/App.jsx`, `/profile`, `/change-password`, and `/notifications` are written explicitly as:

```jsx
<Route
  path="/profile"
  element={
    <ProtectedRoute>
      <RoleLayout>
        <Profile />
      </RoleLayout>
    </ProtectedRoute>
  }
/>
```

And `NotFound.jsx` (`path="*"`) checks `const { user } = useAuth();` to render inside `<RoleLayout>` when signed in or `<PublicLayout>` when signed out. Zero cleverness, immediately readable by any beginner.

### 1.2 Complete API Contract Endpoint Home Map (`v1.0.3-mvp` — All 41 Endpoints)

| Contract § | Method & Path | Target `src/api/` File | Exported Function | Mock Home (`src/mock/`) |
|---|---|---|---|---|
| §1.1 | `POST /auth/register` | `src/api/auth.js` | `registerUser(body)` | `authMock.js` |
| §1.2 | `POST /auth/login` | `src/api/auth.js` | `loginUser(identifier, password)` | `authMock.js` |
| §1.3 | `GET /auth/me` | `src/api/auth.js` | `getMe(options)` | `authMock.js` |
| §1.4 | `PATCH /auth/me` | `src/api/auth.js` | `updateProfile(body)` | `authMock.js` |
| §1.5 | `POST /auth/logout` | `src/api/auth.js` | `logoutUser()` | `authMock.js` |
| §1.6 | `POST /auth/change-password` | `src/api/auth.js` | `changePassword(currentPassword, newPassword)` | `authMock.js` |
| §1.7 | `POST /auth/forgot-password` | `src/api/auth.js` | `forgotPassword(email)` | `authMock.js` |
| §1.8 | `POST /auth/reset-password` | `src/api/auth.js` | `resetPassword(token, newPassword)` | `authMock.js` |
| §2.1 | `GET /reference/governorates` | `src/api/reference.js` | `getGovernorates()` | `catalogMock.js` |
| §2.2 | `GET /settings` | `src/api/settings.js` | `getSettings()` | `catalogMock.js` |
| §2.3 | `GET /health` | `src/api/reference.js` | `getHealth()` | `catalogMock.js` |
| §3.1 | `GET /services` | `src/api/services.js` | `getServices(category)` | `catalogMock.js` |
| §3.2 | `GET /services/:id` | `src/api/services.js` | `getService(id)` | `catalogMock.js` |
| §4.1 | `POST /applications` | `src/api/applications.js` | `createDraftApplication(serviceId)` | `applicationsMock.js` |
| §4.2 | `GET /applications` | `src/api/applications.js` | `getApplications(params)` | `applicationsMock.js` |
| §4.3 | `GET /applications/:id` | `src/api/applications.js` | `getApplication(id)` | `applicationsMock.js` |
| §4.4 | `PATCH /applications/:id` | `src/api/applications.js` | `updateDraftApplication(id, payload)` | `applicationsMock.js` |
| §4.5 | `DELETE /applications/:id` | `src/api/applications.js` | `deleteDraftApplication(id)` | `applicationsMock.js` |
| §4.6 | `POST /applications/:id/payment/mock` | `src/api/applications.js` | `payApplicationMock(id)` | `applicationsMock.js` |
| §4.7 | `POST /applications/:id/submit` | `src/api/applications.js` | `submitApplication(id)` | `applicationsMock.js` |
| §4.8 | `POST /applications/:id/cancel` | `src/api/applications.js` | `cancelApplication(id, reason)` | `applicationsMock.js` |
| §4.9 | `POST /applications/:id/attachments` | `src/api/applications.js` | `uploadAttachment(id, requirementKey, file, onProgress)` | `applicationsMock.js` |
| §4.10 | `GET /applications/:id/attachments/:attachmentId/file` | `src/api/applications.js` | `downloadAttachment(id, attachmentId)` | `applicationsMock.js` |
| §4.11 | `DELETE /applications/:id/attachments/:attachmentId` | `src/api/applications.js` | `deleteAttachment(id, attachmentId)` | `applicationsMock.js` |
| §5.1 | `GET /credentials` | `src/api/credentials.js` | `getCredentials()` | `applicationsMock.js` |
| §5.2 | `GET /credentials/:id` | `src/api/credentials.js` | `getCredential(id)` | `applicationsMock.js` |
| §5.3 | `GET /verify/:qrToken` | `src/api/verify.js` | `verifyCredential(qrToken)` | `catalogMock.js` |
| §6.1 | `GET /notifications` | `src/api/notifications.js` | `getNotifications(params)` | `notificationsMock.js` |
| §6.2 | `GET /notifications/unread-count` | `src/api/notifications.js` | `getUnreadCount()` | `notificationsMock.js` |
| §6.3 | `POST /notifications/:id/read` | `src/api/notifications.js` | `markNotificationRead(id)` | `notificationsMock.js` |
| §6.4 | `POST /notifications/read-all` | `src/api/notifications.js` | `markAllNotificationsRead()` | `notificationsMock.js` |
| §6.6 | `GET /notifications/stream` (SSE) | `src/api/notifications.js` | `getNotificationsStreamUrl()` | Disabled in mock mode (uses 30s polling) |
| §7.1 | `GET /admin/applications` | `src/api/adminApplications.js` | `getAdminApplications(params)` | `adminReviewMock.js` |
| §7.2 | `GET /admin/applications/export` | `src/api/adminApplications.js` | `exportAdminApplications(params)` | `adminReviewMock.js` |
| §7.3 | `GET /admin/applications/:id` | `src/api/adminApplications.js` | `getAdminApplication(id)` | `adminReviewMock.js` |
| §7.4 | `POST /admin/applications/:id/start-review` | `src/api/adminApplications.js` | `startApplicationReview(id)` | `adminReviewMock.js` |
| §7.5 | `POST /admin/applications/:id/approve` | `src/api/adminApplications.js` | `approveApplication(id, note)` | `adminReviewMock.js` |
| §7.6 | `POST /admin/applications/:id/reject` | `src/api/adminApplications.js` | `rejectApplication(id, reasonCode, reason)` | `adminReviewMock.js` |
| §7.7 | `POST /admin/credentials/:id/revoke` | `src/api/adminApplications.js` | `revokeCredential(credentialId, reason)` | `adminReviewMock.js` |
| §8.1 | `GET /admin/services` | `src/api/adminServices.js` | `getAdminServices()` | `adminServicesMock.js` |
| §8.2 | `GET /admin/services/:id` | `src/api/adminServices.js` | `getAdminService(id)` | `adminServicesMock.js` |
| §8.3 | `GET /admin/services/:id/versions/:version` | `src/api/adminServices.js` | `getAdminServiceVersion(id, version)` | `adminServicesMock.js` |
| §8.4 | `POST /admin/services` | `src/api/adminServices.js` | `createAdminService(body)` | `adminServicesMock.js` |
| §8.5 | `PATCH /admin/services/:id` | `src/api/adminServices.js` | `updateAdminService(id, body)` | `adminServicesMock.js` |
| §8.6 | `POST /admin/services/:id/publish` | `src/api/adminServices.js` | `publishAdminService(id)` | `adminServicesMock.js` |
| §8.7 | `POST /admin/services/:id/unpublish` | `src/api/adminServices.js` | `unpublishAdminService(id)` | `adminServicesMock.js` |
| §8.8 | `DELETE /admin/services/:id` | `src/api/adminServices.js` | `deleteAdminService(id)` | `adminServicesMock.js` |
| §9.1 | `GET /admin/deliveries` | `src/api/adminDeliveries.js` | `getAdminDeliveries(params)` | `deliveriesMock.js` |
| §9.2 | `GET /admin/deliveries/:id` | `src/api/adminDeliveries.js` | `getAdminDelivery(id)` | `deliveriesMock.js` |
| §9.3 | `POST /admin/deliveries/:id/assign` | `src/api/adminDeliveries.js` | `assignAdminDelivery(id, agentId)` | `deliveriesMock.js` |
| §9.4 | `GET /agent/deliveries` | `src/api/agentDeliveries.js` | `getAgentDeliveries(params)` | `deliveriesMock.js` |
| §9.5 | `GET /agent/deliveries/:id` | `src/api/agentDeliveries.js` | `getAgentDelivery(id)` | `deliveriesMock.js` |
| §9.6 | `POST /agent/deliveries/:id/start` | `src/api/agentDeliveries.js` | `startAgentDelivery(id)` | `deliveriesMock.js` |
| §9.7 | `POST /agent/deliveries/:id/deliver` | `src/api/agentDeliveries.js` | `confirmAgentDelivery(id, code)` | `deliveriesMock.js` |
| §9.8 | `POST /agent/deliveries/:id/fail` | `src/api/agentDeliveries.js` | `failAgentDelivery(id, body)` | `deliveriesMock.js` |
| §10.1 | `POST /admin/staff` | `src/api/adminPeople.js` | `createStaff(body)` | `adminOpsMock.js` |
| §10.2 | `GET /admin/staff` | `src/api/adminPeople.js` | `getStaff(params)` | `adminOpsMock.js` |
| §10.3 | `PATCH /admin/staff/:id` | `src/api/adminPeople.js` | `updateStaff(id, body)` | `adminOpsMock.js` |
| §10.4 | `GET /admin/citizens` | `src/api/adminPeople.js` | `getCitizens(params)` | `adminOpsMock.js` |
| §10.5 | `PATCH /admin/citizens/:id` | `src/api/adminPeople.js` | `setCitizenActive(id, isActive)` | `adminOpsMock.js` |
| §10.6 | `GET /admin/audit-logs` | `src/api/auditLogs.js` | `getAuditLogs(params)` | `adminOpsMock.js` |
| §10.7 | `GET /admin/stats` | `src/api/adminStats.js` | `getAdminStats()` | `adminOpsMock.js` |
| §10.8 | `PATCH /admin/settings` | `src/api/settings.js` | `updateSettings(body)` | `adminOpsMock.js` |

---

## 2. Complete File-by-File Mapping Table (All 188 `src/` Files + Root/Public/Scripts)

Every single existing file in `src/` (**188 files total**: `103 .jsx`, `51 .js`, `30 .json`, `4 .css`) plus `public/mockServiceWorker.js`, `scripts/*`, and root configs is mapped below.

### 2.1 Public, Scripts & Root Configuration Files

| Old Path | Action / New Path(s) | Exact Reason / Notes |
|---|---|---|
| `public/mockServiceWorker.js` | **Deleted** | MSW browser service worker removed completely; mocks run via plain JS `if (useMocks)` inside `src/api/*.js`. |
| `scripts/check-locales.mjs` | Replaced by `scripts/checkLocales.mjs` | Rewritten to import `src/locales/ar.js` and `src/locales/en.js` directly in Node ESM (no `src/features/*/locales/*.json` directory walk). |
| `scripts/copy-404.mjs` | Kept at `scripts/copy-404.mjs` | 5-line postbuild helper copying `dist/index.html` to `dist/404.html` for static demo hosting. |
| `package.json` | Updated in Phase 4 | Uninstall 7 forbidden packages, delete `"msw"` config block, update `"check:i18n"` script to `node scripts/checkLocales.mjs`. |
| `vite.config.js` | Updated in Phase 4 | Remove `resolve.alias` (`"@"` -> `src`) and `node:path`/`node:url` imports once legacy `src/features/` files are deleted; keep `base` and `/api` dev proxy. |
| `eslint.config.js` | Updated in Phase 4 | Remove `"public/mockServiceWorker.js"` from `ignores`. |
| `.env.example` | Updated in Phase 4 | Update comment on `VITE_USE_MOCKS` to describe plain JS mock mode instead of MSW. |
| `tailwind.config.js` | Kept unchanged | Preserves Navy/Royal Blue design tokens and `darkMode: "class"` (`KEEP_STYLING: yes`). |
| `postcss.config.js` | Kept unchanged | Standard Tailwind + Autoprefixer setup. |
| `index.html` | Kept unchanged | Preserves `<html lang="ar" dir="rtl">`, Google Fonts, Material Icons, and pre-paint `localStorage.theme` script. |

### 2.2 Entry, Shared `src/` Root, Styles, Lib, i18n, Layouts, Components, Mocks & Pages (47 Files)

| Old Path | New Path(s) or Deleted | Exact Reason / Transformation |
|---|---|---|
| `src/main.jsx` | `src/main.jsx` | Rewritten (<= 35 lines): removes `QueryClientProvider`, `i18n` side-effect import, `RootErrorBoundary`, and async MSW `worker.start()`; wraps `<App />` synchronously in `LanguageProvider`, `ToastProvider`, `BrowserRouter`, and `AuthProvider`. |
| `src/App.jsx` | `src/App.jsx` | Rewritten (<= 145 lines): removes `import.meta.glob`, `wrapFeatureRoute`, and `/dev/*` fallback scaffolding; renders explicit `<Routes>` list for all 29 routes + `/forbidden` + `*`. |
| `src/index.css` | `src/styles/index.css` | Moved into `src/styles/index.css` keeping all Tailwind base/component classes (`.btn`, `.input`, `.card`, `.badge`, `.table`, `.page-title`, `.ltr-value`, dark overrides). |
| `src/styles/fid-dark.css` | `src/styles/fid-dark.css` | Kept in `src/styles/fid-dark.css` to preserve dark-mode palette variables and rules (`KEEP_STYLING: yes`). |
| `src/components/BrandLogo.jsx` | `src/components/BrandLogo.jsx` | Kept with relative imports (18 lines). |
| `src/components/ConfirmDialog.jsx` | `src/components/ConfirmDialog.jsx` | Kept; replaces `useTranslation("common")` with `useLanguage()`. |
| `src/components/DevUiPage.jsx` | **Deleted** | Temporary pre-merge component showcase for `/dev/ui`; not part of the 28 production routes. |
| `src/components/EmptyState.jsx` | `src/components/EmptyState.jsx` | Kept unchanged (27 lines). |
| `src/components/ErrorState.jsx` | `src/components/ErrorMessage.jsx` | Renamed to `ErrorMessage.jsx`; uses `useLanguage()` + `getErrorText(error, t)` from `../utils/validators.js`. |
| `src/components/FormField.jsx` | `src/components/FormField.jsx` | Simplified; uses `useLanguage()` for required asterisk `aria-label` and plain props/children. |
| `src/components/index.js` | **Deleted** | Barrel re-export file forbidden by Simplicity Rules; consumers import concrete component files directly. |
| `src/components/LanguageSwitcher.jsx` | `src/components/LanguageToggle.jsx` | Renamed to `LanguageToggle.jsx`; calls `toggleLanguage()` from `LanguageContext` instead of `i18n.changeLanguage`. |
| `src/components/Modal.jsx` | `src/components/Modal.jsx` | Kept (< 145 lines); replaces `useTranslation` with `useLanguage()`. |
| `src/components/PageHeader.jsx` | `src/components/PageHeader.jsx` | Kept unchanged (17 lines). |
| `src/components/Pagination.jsx` | `src/components/Pagination.jsx` | Kept (< 130 lines); replaces `useTranslation` with `useLanguage()` and `t(key, vars)`. |
| `src/components/Spinner.jsx` | `src/components/Spinner.jsx` | Kept (26 lines); replaces `useTranslation` with `useLanguage()`. |
| `src/components/StatusBadge.jsx` | `src/components/StatusBadge.jsx` | Kept (< 95 lines); adds `availability` kind (`DRAFT`, `PUBLISHED`, `UNPUBLISHED`) alongside `application`, `delivery`, `credential`, `payment` using `useLanguage()`. |
| `src/components/ThemeSwitcher.jsx` | `src/components/ThemeToggle.jsx` | Renamed to `ThemeToggle.jsx`; reads/writes `localStorage.theme` and `document.documentElement.classList` directly (uses `useLanguage()` for `aria-label`). |
| `src/components/ToastProvider.jsx` | `src/context/ToastContext.jsx` | Moved to `src/context/ToastContext.jsx` (one of the 3 allowed contexts); removes `useCallback`/`useMemo` and `react-i18next`. |
| `src/i18n/index.js` | `src/context/LanguageContext.jsx` | Replaced by plain React `LanguageContext.jsx` (`localStorage.fastid_lang`, `<html lang dir>`, `t()`, `localize()`); removes `i18next` and `import.meta.glob`. |
| `src/i18n/locales/ar/common.json` | `src/locales/ar.js` | Merged as `"common.*"` flat keys inside `src/locales/ar.js`. |
| `src/i18n/locales/en/common.json` | `src/locales/en.js` | Merged as `"common.*"` flat keys inside `src/locales/en.js`. |
| `src/i18n/useLocalized.js` | **Deleted** (folded into `src/context/LanguageContext.jsx`) | Single custom hook eliminated; `useLanguage()` directly returns `localize(value)` alongside `t` and `lang`. |
| `src/layouts/AdminLayout.jsx` | `src/layouts/AdminLayout.jsx` | Expanded into a self-contained `<= 140`-line layout with explicit Admin `<NavLink>` items (no `SidebarShell` or `navRegistry`). |
| `src/layouts/AgentLayout.jsx` | `src/layouts/AgentLayout.jsx` | Kept (`<= 140` lines) with explicit Agent bottom-tab `<NavLink>` items, `NotificationBell`, `ThemeToggle`, `LanguageToggle`, and `DevRoleBar`. |
| `src/layouts/CitizenLayout.jsx` | `src/layouts/CitizenLayout.jsx` | Expanded into a self-contained `<= 135`-line layout with explicit Citizen `<NavLink>` items (no `SidebarShell` or `navRegistry`). |
| `src/layouts/index.js` | **Deleted** | Barrel re-export file forbidden by Simplicity Rules. |
| `src/layouts/navRegistry.js` | **Deleted** | `import.meta.glob` dynamic nav discovery removed; each layout renders its explicit `<NavLink>` list directly. |
| `src/layouts/OptionalDevRoleSwitcher.jsx` | **Deleted** | Lazy `import.meta.glob` wrapper removed; layouts render `{useMocks && <DevRoleBar />}` directly. |
| `src/layouts/OptionalNotificationBell.jsx` | **Deleted** | `import.meta.glob` wrapper removed; authenticated layouts render `{user && !user.mustChangePassword && <NotificationBell />}` directly. |
| `src/layouts/PublicLayout.jsx` | `src/layouts/PublicLayout.jsx` | Rewritten (`<= 145` lines): replaces `useQuery(["settings"])` with plain `useEffect` calling `getSettings()`, keeps dismissible announcement banner & support footer. |
| `src/layouts/SharedLayout.jsx` | `src/layouts/RoleLayout.jsx` | Renamed to `src/layouts/RoleLayout.jsx` (18 lines) with relative imports. |
| `src/layouts/SidebarShell.jsx` | **Deleted** (inlined cleanly into `CitizenLayout.jsx` & `AdminLayout.jsx`) | 322-line generic shell eliminated so `CitizenLayout.jsx` and `AdminLayout.jsx` are each self-contained and `<= 150` lines. |
| `src/lib/api.js` | `src/api/client.js` + `src/utils/download.js` | Split so both stay `<= 150` lines: core Axios client, `ApiError`, global handlers, and HTTP/upload/download methods in `src/api/client.js`; `parseContentDispositionFilename` in `src/utils/download.js`. |
| `src/lib/auth.jsx` | `src/context/AuthContext.jsx` + `src/components/ProtectedRoute.jsx` + `src/utils/roles.js` | Split cleanly into `AuthContext.jsx` (session state & auth actions, no `queryClient` or `useCallback`/`useMemo`), `ProtectedRoute.jsx` (route guard), and `utils/roles.js` (`getRoleHome`, `resolveRedirect`). |
| `src/lib/errors.js` | `src/utils/validators.js` | `getErrorText` and server field-error extraction (`extractFieldErrors`) merged into `src/utils/validators.js` (no RHF `setError` coupling). |
| `src/lib/format.js` | `src/utils/format.js` | Moved to `src/utils/format.js` (`formatDate`, `formatDateTime`, `formatMoney`, `formatFee`, `maskNationalId`). |
| `src/mocks/browser.js` | **Deleted** | MSW `setupWorker` bootstrapper deleted with MSW removal. |
| `src/mocks/DevRoleSwitcher.jsx` | `src/mock/DevRoleBar.jsx` | Moved to `src/mock/DevRoleBar.jsx`; removes `useQueryClient()` and `/dev/*` links, switches `localStorage.mockRole` + calls `refreshUser()`. |
| `src/mocks/fixtures.js` | `src/mock/fixtures.js` + `src/mock/seedData.js` | Split static reference/user/service fixtures (`fixtures.js`) and initial seeded records (`seedData.js`) so each stays `<= 150` lines. |
| `src/mocks/handlers.js` | `src/mock/authMock.js` + `src/mock/catalogMock.js` | 665-line MSW handler file replaced by plain JS functions in `authMock.js` and `catalogMock.js`, reusing `src/utils/nationalId.js` & `validators.js`. |
| `src/mocks/helpers.js` | `src/mock/store.js` | `paginateItems` and `mockApiError` folded into `src/mock/store.js` (MSW `HttpResponse` removed). |
| `src/mocks/store.js` | `src/mock/store.js` | Moved to `src/mock/store.js`; adds `useMocks` flag, `paginateItems`, and `mockApiError`. |
| `src/pages/DevLoginPage.jsx` | **Deleted** | Pre-merge fallback login page removed because real `src/pages/public/Login.jsx` is always mounted on `/login`. |
| `src/pages/ForbiddenPage.jsx` | `src/pages/Forbidden.jsx` | Renamed to `src/pages/Forbidden.jsx`; uses `useLanguage()` and `getRoleHome` from `../utils/roles.js`. |
| `src/pages/NotFoundPage.jsx` | `src/pages/NotFound.jsx` | Renamed to `src/pages/NotFound.jsx`; wraps itself in `RoleLayout` or `PublicLayout` based on `useAuth().user`. |
| `src/pages/RootErrorBoundary.jsx` | **Deleted** | Class component forbidden by Simplicity Rules; API and UI errors handled via functional page error states (`ErrorMessage`). |

### 2.3 All 14 Feature Modules under `src/features/*` (141 Files)

| Old Path | New Path(s) or Deleted | Exact Reason / Transformation |
|---|---|---|
| **1. `admin-dashboard` (8 files)** | | |
| `src/features/admin-dashboard/api.js` | `src/api/adminStats.js`, `src/api/settings.js` | `getStats` -> `src/api/adminStats.js` (`getAdminStats`); `getSettings` & `updateSettings` -> `src/api/settings.js`. |
| `src/features/admin-dashboard/components/BarList.jsx` | `src/pages/admin/Dashboard.jsx` | 21-line CSS bar list helper inlined directly inside `Dashboard.jsx` (still `<= 120` lines total). |
| `src/features/admin-dashboard/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"adminDashboard.*"`. |
| `src/features/admin-dashboard/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"adminDashboard.*"`. |
| `src/features/admin-dashboard/mocks.js` | `src/mock/adminOpsMock.js` | Plain JS `computeStats()` and `mockUpdateSettings()` moved into `src/mock/adminOpsMock.js`. |
| `src/features/admin-dashboard/pages/DashboardPage.jsx` | `src/pages/admin/Dashboard.jsx` | Rewritten with `useState` + `useEffect` calling `getAdminStats()` (removes `useQuery`). |
| `src/features/admin-dashboard/pages/SettingsPage.jsx` | `src/pages/admin/Settings.jsx` | Rewritten (`<= 130` lines) with controlled `useState` + `utils/validators.js` (removes `useForm`, `useWatch`, `zod`, `useQuery`, `useMutation`). |
| `src/features/admin-dashboard/routes.jsx` | **Deleted** (routes in `src/App.jsx`, nav in `src/layouts/AdminLayout.jsx`) | Auto-discovered route file eliminated; `/admin` and `/admin/settings` declared explicitly. |
| **2. `admin-deliveries` (11 files)** | | |
| `src/features/admin-deliveries/api.js` | `src/api/adminDeliveries.js` | `getAdminDeliveries`, `getAdminDelivery`, `assignAdminDelivery` moved to `src/api/adminDeliveries.js` (agents/governorates imported from `adminPeople.js`/`reference.js`). |
| `src/features/admin-deliveries/components/AssignModal.jsx` | `src/pages/admin/deliveries/AssignModal.jsx` | Rewritten with `useState` + `useEffect` (removes `useQuery`, `useMutation`, `useQueryClient`). |
| `src/features/admin-deliveries/components/darkScope.js` | **Deleted** | Redundant utility string; global dark styles in `src/styles/index.css` already style `.card`, `.label`, `.page-title`, and `.btn-secondary` in dark mode. |
| `src/features/admin-deliveries/components/DeliveryPanel.jsx` | `src/pages/admin/deliveries/DeliveryPanel.jsx` | Rewritten (`<= 75` lines) with `useState` + `useEffect` calling `getAdminDelivery(deliveryId)` and receiving `governorates` prop from parent. |
| `src/features/admin-deliveries/components/Icon.jsx` | **Deleted** | Duplicate `<span className="material-icons">` wrapper (`index.html` already loads Material Icons globally). |
| `src/features/admin-deliveries/components/useGovernorates.js` | **Deleted** | Custom hook forbidden; `Deliveries.jsx` loads `getGovernorates()` in `useEffect` and maps code -> localized name via a 3-line helper. |
| `src/features/admin-deliveries/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"adminDeliveries.*"`. |
| `src/features/admin-deliveries/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"adminDeliveries.*"`. |
| `src/features/admin-deliveries/mocks.js` | `src/mock/deliveriesMock.js`, `src/mock/seedData.js` | Seed rows moved to `seedData.js`; admin delivery mock functions moved to `deliveriesMock.js`. |
| `src/features/admin-deliveries/pages/DeliveriesPage.jsx` | `src/pages/admin/Deliveries.jsx` | Rewritten (`<= 135` lines) with `useState` filters/pagination and `useEffect` loader. |
| `src/features/admin-deliveries/routes.jsx` | **Deleted** (route in `src/App.jsx`, nav in `src/layouts/AdminLayout.jsx`) | Explicit `/admin/deliveries` route in `App.jsx`. |
| **3. `admin-people` (9 files)** | | |
| `src/features/admin-people/api.js` | `src/api/adminPeople.js` | `getStaff`, `createStaff`, `updateStaff`, `getCitizens`, `setCitizenActive` moved to `src/api/adminPeople.js`. |
| `src/features/admin-people/components/StaffFormModal.jsx` | `src/pages/admin/staff/StaffModal.jsx` | Rewritten (`<= 140` lines) with controlled `useState` + `utils/validators.js` (removes `useForm`, `useWatch`, `zod`, `useMutation`, `useQuery`). |
| `src/features/admin-people/components/useListParams.js` | **Deleted** | Custom URL-param hook removed; `Staff.jsx` and `Citizens.jsx` use plain `useState` for filters and `page`. |
| `src/features/admin-people/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"adminPeople.*"`. |
| `src/features/admin-people/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"adminPeople.*"`. |
| `src/features/admin-people/mocks.js` | `src/mock/adminOpsMock.js`, `src/mock/seedData.js` | Citizen seeds moved to `seedData.js`; staff/citizen mock functions moved to `adminOpsMock.js`. |
| `src/features/admin-people/pages/CitizensPage.jsx` | `src/pages/admin/Citizens.jsx` | Rewritten (`<= 125` lines) with plain `useState` + `useEffect` + `ConfirmDialog`. |
| `src/features/admin-people/pages/StaffPage.jsx` | `src/pages/admin/Staff.jsx` | Rewritten (`<= 125` lines) with plain `useState` + `useEffect` + `StaffModal`. |
| `src/features/admin-people/routes.jsx` | **Deleted** (routes in `src/App.jsx`, nav in `src/layouts/AdminLayout.jsx`) | Explicit `/admin/staff` and `/admin/citizens` routes in `App.jsx`. |
| **4. `admin-review` (8 files)** | | |
| `src/features/admin-review/api.js` | `src/api/adminApplications.js` | Review queue, CSV export, detail, start-review, approve, reject, and credential revoke moved to `src/api/adminApplications.js` (attachment download shared from `src/api/applications.js`). |
| `src/features/admin-review/components/DecisionModals.jsx` | `src/pages/admin/reviewDetail/DecisionModals.jsx` | Moved & updated (`<= 95` lines) to use `useLanguage()` and controlled `useState`. |
| `src/features/admin-review/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"adminReview.*"`. |
| `src/features/admin-review/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"adminReview.*"`. |
| `src/features/admin-review/mocks.js` | `src/mock/adminReviewMock.js` | Rewritten without MSW `http`/`HttpResponse`; returns plain objects and UTF-8 BOM CSV `Blob` with formula-injection escaping. |
| `src/features/admin-review/pages/ReviewDetailPage.jsx` | `src/pages/admin/ReviewDetail.jsx`, `src/pages/admin/reviewDetail/ApplicationSections.jsx` | 261-line file split into `ReviewDetail.jsx` (`<= 130` lines: state, fetch, actions, image/PDF preview) and `ApplicationSections.jsx` (`<= 130` lines: read-only cards), each `<= 150` lines. |
| `src/features/admin-review/pages/ReviewQueuePage.jsx` | `src/pages/admin/ReviewQueue.jsx`, `src/pages/admin/reviewQueue/QueueFilters.jsx` | 230-line file split into `ReviewQueue.jsx` (`<= 125` lines: state, fetch, CSV export via `saveBlobToDisk`, table, pagination) and `QueueFilters.jsx` (`<= 100` lines), each `<= 150` lines. |
| `src/features/admin-review/routes.jsx` | **Deleted** (routes in `src/App.jsx`, nav in `src/layouts/AdminLayout.jsx`) | Explicit `/admin/applications` and `/admin/applications/:applicationId` routes in `App.jsx`. |
| **5. `admin-services` (18 files)** | | |
| `src/features/admin-services/api.js` | `src/api/adminServices.js` | All 8 admin service endpoints moved to `src/api/adminServices.js`. |
| `src/features/admin-services/components/AvailabilityBadge.jsx` | **Deleted** (folded into `src/components/StatusBadge.jsx`) | Consolidated into `<StatusBadge kind="availability" value={...} />` to eliminate a 1-prop duplicate badge component. |
| `src/features/admin-services/components/BasicsSection.jsx` | `src/pages/admin/serviceEditor/BasicsSection.jsx` | Rewritten (`<= 90` lines) with plain controlled props (`form`, `errors`, `onChange`, `isNew`) — removes `useFormContext`. |
| `src/features/admin-services/components/darkScope.js` | **Deleted** | Duplicate `darkScope` string unnecessary with global `src/styles/index.css` dark rules. |
| `src/features/admin-services/components/DefinitionView.jsx` | `src/pages/admin/serviceEditor/VersionsDrawer.jsx` | Read-only definition/fields preview combined cleanly with `VersionsDrawer.jsx` (`<= 120` lines total). |
| `src/features/admin-services/components/FormFieldsSection.jsx` | `src/pages/admin/serviceEditor/FieldsSection.jsx` | Rewritten (`<= 140` lines) using plain array `.map()` state updates instead of RHF `useFieldArray` / `useFormContext`. |
| `src/features/admin-services/components/Icon.jsx` | **Deleted** | Duplicate `<span className="material-icons">` wrapper removed. |
| `src/features/admin-services/components/LocalizedInputs.jsx` | **Deleted** (inlined as plain AR/EN inputs in `BasicsSection`, `DocumentsSection`, `FieldsSection`) | Removes RHF `useFormContext` / `useErrorText` indirection in favour of explicit controlled inputs. |
| `src/features/admin-services/components/RequiredDocumentsSection.jsx` | `src/pages/admin/serviceEditor/DocumentsSection.jsx` | Rewritten (`<= 95` lines) using plain array `.map()` state updates instead of `useFieldArray`. |
| `src/features/admin-services/components/useServiceAction.jsx` | **Deleted** | Custom hook returning JSX (`{ request, dialog }`) forbidden; replaced by standard `<ConfirmDialog />` state in `ServicesList.jsx` and `ServiceEditor.jsx`. |
| `src/features/admin-services/components/VersionsDrawer.jsx` | `src/pages/admin/serviceEditor/VersionsDrawer.jsx` | Rewritten (`<= 120` lines) with `useState` + `useEffect` calling `getAdminServiceVersion` instead of `useQuery`. |
| `src/features/admin-services/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"adminServices.*"`. |
| `src/features/admin-services/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"adminServices.*"`. |
| `src/features/admin-services/mocks.js` | `src/mock/adminServicesMock.js` | Plain JS draft/publish/unpublish/delete/version mock functions moved to `src/mock/adminServicesMock.js`. |
| `src/features/admin-services/pages/ServiceEditorPage.jsx` | `src/pages/admin/ServiceEditor.jsx` | Rewritten (`<= 140` lines) with plain `useState` (`form`, `errors`, `serverProblems`), `useEffect` loader & `beforeunload` guard — removes `FormProvider`, `useForm`, `useWatch`, `useMemo`, `zodResolver`. |
| `src/features/admin-services/pages/ServicesListPage.jsx` | `src/pages/admin/ServicesList.jsx` | Rewritten (`<= 115` lines) with `useState` + `useEffect` + `<ConfirmDialog />`. |
| `src/features/admin-services/routes.jsx` | **Deleted** (routes in `src/App.jsx`, nav in `src/layouts/AdminLayout.jsx`) | Explicit `/admin/services`, `/admin/services/new`, and `/admin/services/:serviceId` routes in `App.jsx`. |
| `src/features/admin-services/schema.js` | `src/pages/admin/serviceEditor/serviceValidation.js` | 265-line Zod schema rewritten into `<= 140` lines of plain JS helpers (`emptyServiceForm`, `fromServiceDraft`, `toServicePayload`, `getChangedServiceKeys`, `validateServiceForm`). |
| **6. `agent` (12 files)** | | |
| `src/features/agent/api.js` | `src/api/agentDeliveries.js` | All 5 agent delivery endpoints moved to `src/api/agentDeliveries.js`. |
| `src/features/agent/components/CodeEntry.jsx` | `src/pages/agent/deliveryDetail/CodeEntry.jsx` | Rewritten (`<= 70` lines) with `useState` + `confirmAgentDelivery` `try/catch` (clears on `INVALID_DELIVERY_CODE`, locks on `DELIVERY_CODE_LOCKED`). |
| `src/features/agent/components/darkScope.js` | **Deleted** | Duplicate `darkScope` string removed. |
| `src/features/agent/components/FailForm.jsx` | `src/pages/agent/deliveryDetail/FailForm.jsx` | Rewritten (`<= 80` lines) with controlled `reasonCode` & `reason` state + plain JS validation (removes `useForm`, `useWatch`, `zod`, `useMutation`). |
| `src/features/agent/components/Icon.jsx` | **Deleted** | Duplicate `<span className="material-icons">` wrapper removed. |
| `src/features/agent/components/useGovernorateName.js` | **Deleted** | Custom hook removed; `MyDeliveries.jsx` and `DeliveryDetail.jsx` fetch `getGovernorates()` in `useEffect`. |
| `src/features/agent/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"agent.*"`. |
| `src/features/agent/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"agent.*"`. |
| `src/features/agent/mocks.js` | `src/mock/deliveriesMock.js` | Agent delivery mock logic (including 6-digit code generation on `start` and 5-wrong-attempt lock on `deliver`) moved to `src/mock/deliveriesMock.js`. |
| `src/features/agent/pages/DeliveriesPage.jsx` | `src/pages/agent/MyDeliveries.jsx` | Renamed to `MyDeliveries.jsx` (`<= 95` lines); uses `useState` for `tab` (`active`/`failed`/`delivered`) and `page` + `useEffect` loader. |
| `src/features/agent/pages/DeliveryDetailPage.jsx` | `src/pages/agent/DeliveryDetail.jsx` | Rewritten (`<= 115` lines) with `useState` + `useEffect` calling `getAgentDelivery` and `startAgentDelivery`. |
| `src/features/agent/routes.jsx` | **Deleted** (routes in `src/App.jsx`, nav in `src/layouts/AgentLayout.jsx`) | Explicit `/agent/deliveries` and `/agent/deliveries/:deliveryId` routes in `App.jsx`. |
| **7. `applications` (10 files)** | | |
| `src/features/applications/api.js` | `src/api/applications.js`, `src/utils/download.js` | Citizen list/get/cancel & attachment download merged into `src/api/applications.js`; `openBlobInNewTab` placed in `src/utils/download.js`. |
| `src/features/applications/components/AnswersTable.jsx` | `src/pages/citizen/applicationDetail/SubmittedSummary.jsx` | Merged with submitted address, payment, and attachment open list into `SubmittedSummary.jsx` (`<= 100` lines). |
| `src/features/applications/components/DeliveryCard.jsx` | `src/pages/citizen/applicationDetail/DeliveryTrackingCard.jsx` | Moved & renamed (`<= 55` lines); displays 6-digit `deliveryCode` ONLY while `OUT_FOR_DELIVERY`. |
| `src/features/applications/components/StatusTimeline.jsx` | `src/pages/citizen/applicationDetail/StatusTimeline.jsx` | Moved (`<= 55` lines); uses `useLanguage()`. |
| `src/features/applications/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"applications.*"`. |
| `src/features/applications/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"applications.*"`. |
| `src/features/applications/mocks.js` | `src/mock/applicationsMock.js`, `src/mock/seedData.js` | Seeded applications moved to `seedData.js`; list/get/cancel mock handlers moved to `applicationsMock.js`. |
| `src/features/applications/pages/ApplicationDetailPage.jsx` | `src/pages/citizen/ApplicationDetail.jsx`, `src/pages/citizen/applicationDetail/CancelApplicationModal.jsx` | 225-line file split into `ApplicationDetail.jsx` (`<= 125` lines, with 30s `setInterval` refresh for live statuses & `fastid:notifications-changed` listener) + `CancelApplicationModal.jsx` (`<= 50` lines) + `SubmittedSummary.jsx`. |
| `src/features/applications/pages/ApplicationsPage.jsx` | `src/pages/citizen/Applications.jsx` | Rewritten (`<= 125` lines) with `useState` filters/sort/page and `useEffect` loader. |
| `src/features/applications/routes.jsx` | **Deleted** (routes in `src/App.jsx`, nav in `src/layouts/CitizenLayout.jsx`) | Explicit `/applications` and `/applications/:applicationId` routes in `App.jsx`. |
| **8. `apply` (14 files)** | | |
| `src/features/apply/api.js` | `src/api/applications.js` | Draft create/patch/delete, attachment upload/delete, mock pay, and submit merged into `src/api/applications.js` (service/governorates imported from `services.js`/`reference.js`). |
| `src/features/apply/components/DeliveryAddressStep.jsx` | `src/pages/citizen/apply/StepAddress.jsx` | 282-line RHF/Zod/`forwardRef` file rewritten (`<= 135` lines) with plain controlled `useState`, `user.phone` default prefill, and ordinary `onSave` / `onNext` props. |
| `src/features/apply/components/DocumentsStep.jsx` | `src/pages/citizen/apply/StepDocuments.jsx` | 224-line file streamlined (`<= 140` lines) keeping client MIME/size checks, `uploadAttachment` progress bar (`onProgress`), replace, and delete. |
| `src/features/apply/components/DynamicForm.jsx` | `src/pages/citizen/apply/StepDetails.jsx` | 267-line RHF/Zod/`forwardRef` file rewritten (`<= 140` lines) with plain controlled `values` & `errors` state, 1.5s `setTimeout` draft autosave in `useEffect`, and `validateStepDetails.js`. |
| `src/features/apply/components/ReviewSubmitStep.jsx` | `src/pages/citizen/apply/StepReview.jsx` | 294-line file streamlined (`<= 145` lines) keeping summary sections, step jump buttons, mock payment (`POST /applications/:id/payment/mock`), discard `ConfirmDialog`, and submit. |
| `src/features/apply/components/WizardStepper.jsx` | `src/pages/citizen/apply/WizardStepper.jsx` | Moved (`<= 45` lines); uses `useLanguage()` and standard Royal Blue active styling. |
| `src/features/apply/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"apply.*"`. |
| `src/features/apply/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"apply.*"`. |
| `src/features/apply/mocks.js` | `src/mock/applicationsMock.js` | 483-line MSW mock rewritten into concise plain JS functions inside `src/mock/applicationsMock.js` enforcing strict contract §4 validation & error codes. |
| `src/features/apply/pages/ApplyPage.jsx` | `src/pages/citizen/Apply.jsx` | 439-line file rewritten (`<= 140` lines) with plain `useState` (`step` `1..4`, `service`, `application`, `status`, `submitError`) — removes `useCallback`, `useMutation`, `queryClient`, `forwardRef` refs, and hash listeners. |
| `src/features/apply/routes.jsx` | **Deleted** (route in `src/App.jsx`) | Explicit `/apply/:serviceId` route in `App.jsx`. |
| `src/features/apply/theme.css` | **Deleted** (unified into `src/styles/index.css` & `src/styles/fid-dark.css`) | Feature-scoped CSS overrides replaced by existing shared `.card`, `.btn`, `.input` classes and `fid-dark.css`. |
| `src/features/apply/utils/buildFormSchema.js` | `src/pages/citizen/apply/validateStepDetails.js` | 170-line Zod schema builder replaced by `<= 95` lines of plain JS `buildInitialAnswers`, `getChangedAnswers`, and `validateDynamicFields` (checking `required`, `minLength`, `maxLength`, `min`, `max`, `minDate`, `maxDate`, `pattern`). |
| `src/features/apply/utils/serverFieldErrors.js` | `src/utils/validators.js` | 11-line prefix filter merged into `extractFieldErrors(error, t, prefix)` in `src/utils/validators.js`. |
| **9. `audit-logs` (6 files)** | | |
| `src/features/audit-logs/api.js` | `src/api/auditLogs.js` | Moved to `src/api/auditLogs.js` (`getAuditLogs`). |
| `src/features/audit-logs/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"auditLogs.*"`. |
| `src/features/audit-logs/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"auditLogs.*"`. |
| `src/features/audit-logs/mocks.js` | `src/mock/adminOpsMock.js`, `src/mock/seedData.js` | Audit log seeds moved to `seedData.js`; filter/pagination handler moved to `adminOpsMock.js`. |
| `src/features/audit-logs/pages/AuditLogsPage.jsx` | `src/pages/admin/AuditLogs.jsx`, `src/pages/admin/auditLogs/AuditFilters.jsx` | 165-line file split into `AuditLogs.jsx` (`<= 105` lines: state, fetch, expandable metadata table, pagination) and `AuditFilters.jsx` (`<= 75` lines), each `<= 150` lines. |
| `src/features/audit-logs/routes.jsx` | **Deleted** (route in `src/App.jsx`, nav in `src/layouts/AdminLayout.jsx`) | Explicit `/admin/audit-logs` route in `App.jsx`. |
| **10. `auth` (14 files)** | | |
| `src/features/auth/api.js` | `src/api/auth.js` | Merged with `loginUser`, `registerUser`, `getMe`, `logoutUser` into single `src/api/auth.js` covering Contract §1.1–1.8. |
| `src/features/auth/components/AuthCard.jsx` | **Deleted** (inlined as `<div className="mx-auto max-w-md"><div className="card p-6">` in auth pages) | 13-line wrapper removed to avoid unnecessary component indirection. |
| `src/features/auth/components/PasswordInput.jsx` | `src/components/PasswordInput.jsx` | Moved to `src/components/PasswordInput.jsx` (used in 4 pages across `public/` and `shared/`); accepts controlled `value` & `onChange` instead of RHF `registration`. |
| `src/features/auth/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"auth.*"`. |
| `src/features/auth/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"auth.*"`. |
| `src/features/auth/mocks.js` | **Deleted** (auth mocks live in `src/mock/authMock.js`) | Empty 2-line placeholder removed. |
| `src/features/auth/pages/ChangePasswordPage.jsx` | `src/pages/shared/ChangePassword.jsx` | Moved to `shared/ChangePassword.jsx` (`<= 95` lines); controlled `useState` + `checkPassword`, refreshes `user` to clear `mustChangePassword` and redirects to `getRoleHome(user.role)`. |
| `src/features/auth/pages/ForgotPasswordPage.jsx` | `src/pages/public/ForgotPassword.jsx` | Moved to `public/ForgotPassword.jsx` (`<= 65` lines); controlled `email` state + `isValidEmail`. |
| `src/features/auth/pages/LoginPage.jsx` | `src/pages/public/Login.jsx` | Moved to `public/Login.jsx` (`<= 90` lines); controlled `identifier` & `password`, honours `?from=` via `resolveRedirect` and `mustChangePassword` redirect. |
| `src/features/auth/pages/ProfilePage.jsx` | `src/pages/shared/Profile.jsx` | Moved to `shared/Profile.jsx` (`<= 105` lines); controlled `phone` & `preferredLanguage` form calling `updateProfile` + `refreshUser()` + `setLanguage()`. |
| `src/features/auth/pages/RegisterPage.jsx` | `src/pages/public/Register.jsx` | Moved to `public/Register.jsx` (`<= 140` lines); controlled `useState` + live `parseNationalId` birthDate/gender preview + `utils/validators.js`. |
| `src/features/auth/pages/ResetPasswordPage.jsx` | `src/pages/public/ResetPassword.jsx` | Moved to `public/ResetPassword.jsx` (`<= 85` lines); reads `?token=` via `useSearchParams()` and validates `newPassword` with `checkPassword`. |
| `src/features/auth/routes.jsx` | **Deleted** (routes in `src/App.jsx`, profile nav in layouts) | Explicit routes in `App.jsx`. |
| `src/features/auth/utils.js` | `src/utils/validators.js`, `src/utils/nationalId.js` | Split cleanly: `isValidEmail`, `normalizePhone`, `isValidPhone`, `isValidFullName`, `checkPassword` -> `src/utils/validators.js`; `parseNationalId` / `validateNationalId` -> `src/utils/nationalId.js`. |
| **11. `catalog` (9 files)** | | |
| `src/features/catalog/api.js` | `src/api/services.js` | Moved to `src/api/services.js` (`getServices`, `getService`). |
| `src/features/catalog/components/ServiceCard.jsx` | `src/pages/public/ServiceCard.jsx`, `src/utils/format.js` | Card moved to `src/pages/public/ServiceCard.jsx` (`<= 30` lines); `useFeeText` custom hook replaced by pure `formatFee(fee, lang, freeText)` in `src/utils/format.js`. |
| `src/features/catalog/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"catalog.*"`. |
| `src/features/catalog/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"catalog.*"`. |
| `src/features/catalog/mocks.js` | **Deleted** (service mocks live in `src/mock/catalogMock.js`) | Empty 2-line placeholder removed. |
| `src/features/catalog/pages/CatalogPage.jsx` | `src/pages/public/Services.jsx` | Renamed to `Services.jsx` (`<= 80` lines); uses `useState` for `category` & client `search` + `useEffect` calling `getServices(category)`. |
| `src/features/catalog/pages/LandingPage.jsx` | `src/pages/public/Landing.jsx` | Renamed to `Landing.jsx` (`<= 75` lines); uses `useEffect` calling `getServices()` for featured cards. |
| `src/features/catalog/pages/ServiceDetailPage.jsx` | `src/pages/public/ServiceDetail.jsx` | Renamed to `ServiceDetail.jsx` (`<= 95` lines); uses `useEffect` calling `getService(serviceId)` and `formatFee`. |
| `src/features/catalog/routes.jsx` | **Deleted** (routes in `src/App.jsx`, nav in `src/layouts/PublicLayout.jsx`) | Explicit `/`, `/services`, and `/services/:serviceId` routes in `App.jsx`. |
| **12. `credentials` (7 files)** | | |
| `src/features/credentials/api.js` | `src/api/credentials.js` | Moved to `src/api/credentials.js` (`getCredentials`, `getCredential`). |
| `src/features/credentials/components/CredentialCard.jsx` | `src/pages/citizen/credentials/CredentialCard.jsx`, `src/components/QrCodeBox.jsx` | QR rendering wrapped cleanly in `src/components/QrCodeBox.jsx`; credential details & copy-link card in `src/pages/citizen/credentials/CredentialCard.jsx` (`<= 60` lines). |
| `src/features/credentials/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"credentials.*"`. |
| `src/features/credentials/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"credentials.*"`. |
| `src/features/credentials/mocks.js` | `src/mock/applicationsMock.js`, `src/mock/seedData.js` | Seeded credentials moved to `seedData.js`; `mockGetCredentials` & `mockGetCredential` moved to `applicationsMock.js`. |
| `src/features/credentials/pages/CredentialsPage.jsx` | `src/pages/citizen/Credentials.jsx` | Renamed to `Credentials.jsx` (`<= 55` lines); uses `useState` + `useEffect` calling `getCredentials()`. |
| `src/features/credentials/routes.jsx` | **Deleted** (route in `src/App.jsx`, nav in `src/layouts/CitizenLayout.jsx`) | Explicit `/credentials` route in `App.jsx`. |
| **13. `notifications` (8 files)** | | |
| `src/features/notifications/api.js` | `src/api/notifications.js`, `src/utils/roles.js` | Notification endpoints + `getNotificationsStreamUrl()` in `src/api/notifications.js`; `getNotificationTarget` moved to `src/utils/roles.js`. |
| `src/features/notifications/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"notifications.*"`. |
| `src/features/notifications/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"notifications.*"`. |
| `src/features/notifications/mocks.js` | `src/mock/notificationsMock.js`, `src/mock/seedData.js` | Seeded notifications moved to `seedData.js`; list/unread-count/read/read-all mock functions moved to `notificationsMock.js`. |
| `src/features/notifications/NotificationBell.jsx` | `src/components/NotificationBell.jsx` | Rewritten (`<= 145` lines) with `useState` + `useEffect`: unread count, dropdown list, `EventSource` SSE stream (when `!useMocks`) with automatic 30s `setInterval` polling fallback, and `CustomEvent("fastid:notifications-changed")` broadcast. |
| `src/features/notifications/pages/NotificationsPage.jsx` | `src/pages/shared/Notifications.jsx` | Rewritten (`<= 140` lines) with `useState` (`unreadOnly`, `page`, `items`, `meta`) + `useEffect` loader + `fastid:notifications-changed` listener. |
| `src/features/notifications/routes.jsx` | **Deleted** (route in `src/App.jsx`, nav in authenticated layouts) | Explicit `/notifications` route in `App.jsx`. |
| `src/features/notifications/theme.css` | **Deleted** (unified into `src/styles/index.css` & `src/styles/fid-dark.css`) | Scoped duplicate `.card`/`.btn` CSS removed in favour of shared Tailwind design tokens & `fid-dark.css`. |
| **14. `verify` (7 files)** | | |
| `src/features/verify/api.js` | `src/api/verify.js` | Moved to `src/api/verify.js` (`verifyCredential(qrToken)`). |
| `src/features/verify/locales/ar.json` | `src/locales/ar.js` | Flattened into `src/locales/ar.js` under `"verify.*"`. |
| `src/features/verify/locales/en.json` | `src/locales/en.js` | Flattened into `src/locales/en.js` under `"verify.*"`. |
| `src/features/verify/mocks.js` | `src/mock/catalogMock.js` | `mockVerifyCredential` (supporting `valid-token`, `revoked-token`, `expired-token`, plus dynamic credentials in `db.credentials` with masked holder name) moved to `catalogMock.js`. |
| `src/features/verify/pages/VerifyPage.jsx` | `src/pages/public/Verify.jsx`, `src/components/QrScannerBox.jsx` | `Verify.jsx` (`<= 80` lines) keeps URL/token paste input (`extractToken`) and adds optional camera QR scan via `<QrScannerBox onScan={...} />`. |
| `src/features/verify/pages/VerifyResultPage.jsx` | `src/pages/public/VerifyResult.jsx` | Renamed to `VerifyResult.jsx` (`<= 85` lines); uses `useState` + `useEffect` calling `verifyCredential(qrToken)`. |
| `src/features/verify/routes.jsx` | **Deleted** (routes in `src/App.jsx`, nav in `src/layouts/PublicLayout.jsx`) | Explicit `/verify` and `/verify/:qrToken` routes in `App.jsx`. |

---

## 3. Libraries Removal & Plain-React Replacement Recipes

### 3.1 Package Disposition Summary

| Package | Current Section | Target Action | Plain-React Replacement |
|---|---|---|---|
| `@tanstack/react-query` | `dependencies` | **REMOVE** | `useState` (`data`, `loading`, `error`) + `useEffect` (`let ignore = false` cleanup) + `async/await` event handlers (`try / catch / finally`). |
| `react-hook-form` | `dependencies` | **REMOVE** | Controlled inputs (`value` / `checked` + `onChange`) backed by `useState` form object + `errors` object. |
| `@hookform/resolvers` | `dependencies` | **REMOVE** | Plain `validate*(form)` call at the top of `handleSubmit(event)` before calling the API. |
| `zod` | `dependencies` | **REMOVE** | Pure JS functions in `src/utils/validators.js`, `src/utils/nationalId.js`, `validateStepDetails.js`, and `serviceValidation.js`. |
| `i18next` | `dependencies` | **REMOVE** | `src/context/LanguageContext.jsx` + flat dictionaries `src/locales/ar.js` & `src/locales/en.js`. |
| `react-i18next` | `dependencies` | **REMOVE** | `const { t, localize, lang, isRtl, toggleLanguage } = useLanguage();`. |
| `msw` | `devDependencies` + `"msw"` block | **REMOVE** | `if (useMocks) return mockXxx(...)` inside `src/api/*.js` + `src/mock/store.js` + `src/mock/DevRoleBar.jsx`. |
| `react`, `react-dom` | `dependencies` | **KEEP** | Core UI library (`18.3.1`). |
| `react-router-dom` | `dependencies` | **KEEP** | Explicit SPA routing (`6.30.6`). |
| `axios` | `dependencies` | **KEEP** | HTTP client with `withCredentials: true`, `onUploadProgress`, and `responseType: "blob"`. |
| `qrcode.react` | `dependencies` | **KEEP** | Renders credential verification QR SVG inside `src/components/QrCodeBox.jsx`. |
| `html5-qrcode` | `dependencies` | **KEEP** | Camera QR code scanner wrapped cleanly inside `src/components/QrScannerBox.jsx` for `/verify`. |
| `tailwindcss`, `postcss`, `autoprefixer` | `devDependencies` | **KEEP** | Existing styling, RTL logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`), and dark mode. |
| `eslint` + plugins + `vite` | `devDependencies` | **KEEP** | Build & lint toolchain. |

### 3.2 Exact Plain-React Technical Recipes

#### Recipe A — Data Fetching, Refetching & Polling (Replacing `@tanstack/react-query`)
```jsx
const [items, setItems] = useState([]);
const [meta, setMeta] = useState(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);
const [reloadKey, setReloadKey] = useState(0);

useEffect(() => {
  let ignore = false;
  setLoading(true);
  setError(null);

  getApplications({ page, pageSize: 20, status, serviceId, sort })
    .then((res) => {
      if (ignore) return;
      setItems(res.data);
      setMeta(res.meta);
    })
    .catch((err) => {
      if (!ignore) setError(err);
    })
    .finally(() => {
      if (!ignore) setLoading(false);
    });

  return () => {
    ignore = true;
  };
}, [page, status, serviceId, sort, reloadKey]);

// Retry or post-mutation refresh:
const refresh = () => setReloadKey((n) => n + 1);
```

#### Recipe B — Controlled Forms, Validation & Server Field Errors (Replacing `react-hook-form` + `zod`)
```jsx
const [form, setForm] = useState({ email: "", phone: "" });
const [errors, setErrors] = useState({});
const [submitting, setSubmitting] = useState(false);

function updateField(key, value) {
  setForm((prev) => ({ ...prev, [key]: value }));
  if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
}

async function handleSubmit(event) {
  event.preventDefault();
  const clientErrors = {};
  if (!isValidEmail(form.email)) clientErrors.email = t("auth.validation.email");
  if (!isValidPhone(form.phone)) clientErrors.phone = t("auth.validation.phone");
  if (Object.keys(clientErrors).length > 0) {
    setErrors(clientErrors);
    return;
  }

  setSubmitting(true);
  try {
    await updateProfile({ phone: normalizePhone(form.phone) });
    toast.success(t("auth.profile.saved"));
  } catch (err) {
    const fieldErrors = extractFieldErrors(err, t);
    if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
    else toast.error(getErrorText(err, t));
  } finally {
    setSubmitting(false);
  }
}
```

#### Recipe C — Multipart Upload Progress via Axios `onUploadProgress`
- In `src/api/client.js`: `apiUpload(path, formData, { onProgress })` omits `Content-Type` (so the browser attaches `multipart/form-data; boundary=...`) and computes `const percent = Math.min(100, Math.round((event.loaded * 100) / event.total)); onProgress(percent);`.
- In `src/pages/citizen/apply/StepDocuments.jsx`: `const [uploadPercent, setUploadPercent] = useState({});` updates `{ [requirementKey]: percent }` during `uploadAttachment(applicationId, key, file, (pct) => setUploadPercent((p) => ({ ...p, [key]: pct })))` and renders a progress bar while uploading.

#### Recipe D — Authenticated Blob / CSV Download + Blob JSON Error Parsing
- In `src/api/client.js`: `apiDownload(path, { params })` sends `responseType: "blob"` and `withCredentials: true`, then extracts `filename` from `response.headers["content-disposition"]` via `parseContentDispositionFilename` in `src/utils/download.js` (handling RFC 5987 `filename*=UTF-8''...` Arabic names and `applications-YYYYMMDD.csv`).
- **Critical Contract Rule (§0.3 & §7.2):** When a `responseType: "blob"` request fails (e.g. `400 EXPORT_TOO_LARGE`, `401 UNAUTHENTICATED`, `404 ATTACHMENT_NOT_FOUND`), Axios places a `Blob` in `error.response.data`. `normalizeError` in `src/api/client.js` checks `if (payload instanceof Blob)`, reads `JSON.parse(await payload.text())`, builds `ApiError` (`code`, `status`, `retryAfter`, `field`, `details`), and runs global handlers (`401`, `403`, `429`) identically to JSON calls.

#### Recipe E — `LanguageContext` + Plain `t(key, vars)` & `localize(obj)` (Replacing `i18next`)
```jsx
import ar from "../locales/ar.js";
import en from "../locales/en.js";

const DICTIONARIES = { ar, en };

export function translate(lang, key, vars) {
  const table = DICTIONARIES[lang] || DICTIONARIES.ar;
  const raw = table[key] ?? DICTIONARIES.en[key] ?? key;
  if (!vars || typeof raw !== "string") return raw;
  return raw.replace(/\{(\w+)\}/g, (_, token) =>
    vars[token] !== undefined && vars[token] !== null ? String(vars[token]) : ""
  );
}

export function localizeValue(lang, value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value[lang] || value.ar || value.en || "";
}
```
- `LanguageProvider` reads initial language from `localStorage.getItem("fastid_lang")` (default `"ar"`), sets `document.documentElement.lang = lang` and `document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"` synchronously on mount and on change, and saves updates back to `localStorage.fastid_lang`.

#### Recipe F — Plain `if (useMocks)` Switch + `DevRoleBar` (Replacing `msw`)
```js
// src/api/services.js
import { apiGet } from "./client.js";
import { useMocks } from "../mock/store.js";
import { mockGetService, mockGetServices } from "../mock/catalogMock.js";

export async function getServices(category) {
  if (useMocks) return mockGetServices(category);
  const res = await apiGet("/services", { params: { category } });
  return res.data;
}

export async function getService(id) {
  if (useMocks) return mockGetService(id);
  const res = await apiGet(`/services/${id}`);
  return res.data;
}
```
- `useMocks` is `(import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === "true") || import.meta.env.MODE === "demo"`.
- `mockApiError(code, status, extra)` constructs the exact same `ApiError` from `../api/client.js` and invokes `dispatchGlobalApiError(err)` (unless `skipGlobalHandlers` is set, e.g., on `getMe` bootstrap or `loginUser`), so `401 UNAUTHENTICATED`, `403 PASSWORD_CHANGE_REQUIRED`, `403 ACCOUNT_DISABLED`, and `429 RATE_LIMITED` behave identically in mock mode and real API mode.
- `src/mock/DevRoleBar.jsx` renders in layout footers when `useMocks` is true, allowing instant switching between `CITIZEN`, `ADMIN`, `AGENT`, and logged-out Guest via `setMockRole(role)` -> `await refreshUser()` -> `navigate(getRoleHome(role))`.

---

## 4. Migration Order, Git Strategy & Phase 3 Swarm Plan

### 4.1 Git Branch & Teammate Merge Freeze Strategy

1. **Merge Freeze Notice Before Phase 2:** Notify all teammates to pause opening or merging PRs into `main` (especially anything under `src/features/*`) until the structural flatten merges, preventing painful rename/delete merge conflicts.
2. **Dedicated Branch:** Create and check out `refactor/simple-structure` from clean `main` at the start of Phase 2 (`git checkout -b refactor/simple-structure`).
3. **Green-Build Gate Per Phase:** Every phase ends with `npm run check:i18n`, `npm run lint`, and `npm run build` passing before committing a clean phase checkpoint commit on `refactor/simple-structure`. Never force-push or touch `.env` / secrets.

### 4.2 Five-Phase Execution Sequence

```mermaid
flowchart LR
  P01["Phase 0 & 1\nAudit, Checklist & Plan\n(Read-Only)"] --> P2["Phase 2\nSingle Foundation Builder\n(Shared Layers + Page Stubs)"]
  P2 --> P3["Phase 3\n4 Isolated Page Workers\n+ 1 Verifier"]
  P3 --> P4["Phase 4\nDelete Legacy Folders,\nRemove @/ & npm uninstall"]
  P4 --> P5["Phase 5\nFull E2E Verification &\nEgyptian Arabic Docs"]
```

- **Phase 2 — Single Foundation Builder (Sequential, 1 Agent):**
  Builds 100% of the shared target architecture so Phase 3 workers never touch shared files:
  1. `src/styles/index.css` & confirm `src/styles/fid-dark.css`.
  2. `src/locales/ar.js`, `src/locales/en.js` (flattening `common` + all 14 feature locale pairs with `{var}` placeholders) + `scripts/checkLocales.mjs` (verify key & placeholder parity immediately).
  3. `src/utils/format.js`, `validators.js`, `nationalId.js`, `roles.js`, `download.js`.
  4. `src/api/client.js` + all 15 endpoint modules (`auth.js`, `reference.js`, `settings.js`, `services.js`, `applications.js`, `credentials.js`, `verify.js`, `notifications.js`, `adminApplications.js`, `adminServices.js`, `adminDeliveries.js`, `agentDeliveries.js`, `adminPeople.js`, `auditLogs.js`, `adminStats.js`).
  5. `src/mock/store.js`, `fixtures.js`, `seedData.js`, all 8 `*Mock.js` modules, and `DevRoleBar.jsx`.
  6. `src/context/LanguageContext.jsx`, `ToastContext.jsx`, `AuthContext.jsx`.
  7. All 17 `src/components/*.jsx` files (`BrandLogo`, `Spinner`, `ErrorMessage`, `EmptyState`, `PageHeader`, `Pagination`, `StatusBadge`, `Modal`, `ConfirmDialog`, `FormField`, `PasswordInput`, `ProtectedRoute`, `NotificationBell`, `QrCodeBox`, `QrScannerBox`, `ThemeToggle`, `LanguageToggle`).
  8. `src/layouts/PublicLayout.jsx`, `CitizenLayout.jsx`, `AdminLayout.jsx`, `AgentLayout.jsx`, `RoleLayout.jsx`.
  9. `src/pages/NotFound.jsx`, `src/pages/Forbidden.jsx`, minimal placeholder stubs for the 27 route page files under `src/pages/{public,citizen,admin,agent,shared}/`, plus final `src/App.jsx` and `src/main.jsx`.
  10. Verify `npm run build` and `node scripts/checkLocales.mjs` pass 100% before starting Phase 3.

- **Phase 3 — Parallel Page Migration Swarm (4 Isolated Folder Workers + 1 Verifier):**

| Swarm Member | Exclusive Write Ownership (`src/pages/...`) | Routes Covered | Forbidden to Touch (Read-Only!) |
|---|---|---|---|
| **Worker 1 (`pages-public`)** | `src/pages/public/**` (`Landing.jsx`, `Services.jsx`, `ServiceCard.jsx`, `ServiceDetail.jsx`, `Login.jsx`, `Register.jsx`, `ForgotPassword.jsx`, `ResetPassword.jsx`, `Verify.jsx`, `VerifyResult.jsx`) | `/`, `/services`, `/services/:serviceId`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify`, `/verify/:qrToken` (9 routes) | `src/api/**`, `src/mock/**`, `src/context/**`, `src/components/**`, `src/layouts/**`, `src/locales/**`, `src/utils/**`, `src/styles/**`, `src/App.jsx`, `src/main.jsx`, other `src/pages/*` folders |
| **Worker 2 (`pages-citizen`)** | `src/pages/citizen/**` (`Applications.jsx`, `ApplicationDetail.jsx`, `applicationDetail/*`, `Apply.jsx`, `apply/*`, `Credentials.jsx`, `credentials/*`) | `/applications`, `/applications/:applicationId`, `/apply/:serviceId`, `/credentials` (4 routes) | Same read-only boundary |
| **Worker 3 (`pages-admin-a`)** | `src/pages/admin/Dashboard.jsx`, `ReviewQueue.jsx`, `reviewQueue/*`, `ReviewDetail.jsx`, `reviewDetail/*`, `ServicesList.jsx`, `ServiceEditor.jsx`, `serviceEditor/*` | `/admin`, `/admin/applications`, `/admin/applications/:applicationId`, `/admin/services`, `/admin/services/new`, `/admin/services/:serviceId` (6 route paths) | Same read-only boundary + Worker 4's admin files |
| **Worker 4 (`pages-admin-b-agent-shared`)** | `src/pages/admin/Deliveries.jsx`, `deliveries/*`, `Staff.jsx`, `staff/*`, `Citizens.jsx`, `AuditLogs.jsx`, `auditLogs/*`, `Settings.jsx` + `src/pages/agent/**` + `src/pages/shared/**` | `/admin/deliveries`, `/admin/staff`, `/admin/citizens`, `/admin/audit-logs`, `/admin/settings`, `/agent/deliveries`, `/agent/deliveries/:deliveryId`, `/profile`, `/change-password`, `/notifications` (10 routes) | Same read-only boundary + Worker 3's admin files |
| **Verifier (`verifier`)** | Read-only across entire repo | Audits all 4 slices against `BEHAVIOUR_CHECKLIST.md`, `<= 150`-line budget, zero forbidden imports/hooks, lint & build | Never edits author files directly; posts exact fix requests to `@worker` |

  *Swarm Coordination Rule:* If any Phase 3 worker needs a missing translation key or mock edge-case adjustment, they post a short note to `@coordinator` rather than touching `src/locales/*` or `src/mock/*`, guaranteeing **zero merge/write conflicts**.

- **Phase 4 — Legacy Cleanup, Dependency Removal & Config Tightening (1 Agent):**
  1. Delete all legacy directories and files: `src/features/`, `src/lib/`, `src/i18n/`, `src/mocks/`, `src/index.css`, `src/components/{index.js,DevUiPage.jsx,ErrorState.jsx,LanguageSwitcher.jsx,ThemeSwitcher.jsx,ToastProvider.jsx}`, `src/layouts/{index.js,navRegistry.js,OptionalDevRoleSwitcher.jsx,OptionalNotificationBell.jsx,SharedLayout.jsx,SidebarShell.jsx}`, `src/pages/{DevLoginPage.jsx,ForbiddenPage.jsx,NotFoundPage.jsx,RootErrorBoundary.jsx}`, `public/mockServiceWorker.js`, and `scripts/check-locales.mjs`.
  2. Run `npm uninstall @tanstack/react-query react-hook-form @hookform/resolvers zod i18next react-i18next msw` and remove `"msw"` from `package.json`; update `"check:i18n": "node scripts/checkLocales.mjs"`.
  3. Remove `@` alias from `vite.config.js`, remove `public/mockServiceWorker.js` from `eslint.config.js`, and update `.env.example`.
  4. Verify `npm run check:i18n`, `npm run lint`, `npm run build`, and `npm run build:demo` all succeed with zero warnings/errors, and run an automated budget check confirming every component/code file in `src/` (excluding `src/locales/*.js`) is `<= 150` lines.

- **Phase 5 — End-to-End Verification & Student Documentation:**
  1. Tick and verify every single item in `BEHAVIOUR_CHECKLIST.md` across all 28 screens, all 3 roles (`CITIZEN`, `ADMIN`, `AGENT`) + public visitor, Arabic RTL & English LTR, light & dark themes, upload progress, CSV/file blob downloads, QR rendering/scanning, SSE/polling notifications, and 6-digit delivery code + 5-attempt lock.
  2. Author `CODE_GUIDE.md` (in friendly, crystal-clear **Egyptian Arabic** walking beginner teammates through the folder layout, how `App.jsx` routes work, how the 3 contexts work, how an API call flows from button click -> `src/api/*.js` -> backend/mock, and how to add or edit a form/page), `MIGRATION_NOTES.md`, and `REFACTOR_REPORT.md` (before vs. after file counts, LOC, bundle size, and dependency count).

---

## 5. Recorded Design Decisions & Risk Register

### 5.1 Delegated Design Decisions Recorded

1. **Component-State Pagination & Filters (`useState`), with 3 Explicit URL Parameter Exceptions:**
   - All table/list filters, search queries, tabs, sort selectors, and `page`/`pageSize` states live in plain `useState` inside their page component (resetting `page` to `1` when a filter changes). This deletes `useListParams` and URL query-sync boilerplate across 9 list pages.
   - **The 3 Preserved URL Parameters:**
     1. `/reset-password?token=...` (`useSearchParams` reads the emailed reset token, Contract §1.8).
     2. `/verify/:qrToken` (`useParams` reads the verification QR token, Contract §5.3).
     3. `/login?from=...` (`useSearchParams` reads `from` and validates it via `resolveRedirect(from, user.role)` so `401` and `ProtectedRoute` redirects land back on the intended page).
   - Standard route path parameters (`:serviceId`, `:applicationId`, `:deliveryId`) continue using `useParams()`. Wizard step (`1..4`) in `/apply/:serviceId` uses `useState(1)` instead of `window.location.hash` listeners.
2. **Dark Mode Kept Without a 4th Context (`KEEP_STYLING: yes`):**
   - Retains `index.html` pre-paint `<script>` reading `localStorage.getItem("theme")`, Tailwind `darkMode: "class"`, `src/styles/index.css`, and `src/styles/fid-dark.css`.
   - `ThemeToggle.jsx` toggles `document.documentElement.classList.toggle("dark", nextDark)` and writes `localStorage.setItem("theme", nextDark ? "dark" : "light")` using local button state — preserving the strict 3-Context limit.
3. **Hard `<= 150`-Line File Budget via Co-Located Sibling Page Subfolders:**
   - Complex pages (`Apply`, `ApplicationDetail`, `ReviewQueue`, `ReviewDetail`, `ServiceEditor`, `Deliveries`, `Staff`, `AuditLogs`, `DeliveryDetail`, `Credentials`) place their single-page sub-sections inside a lowercase sibling folder (`pages/citizen/apply/`, `pages/admin/serviceEditor/`, etc.).
   - `src/components/` stays clean and small, holding only components shared by 3+ pages or thin third-party/protocol wrappers (`QrCodeBox`, `QrScannerBox`, `NotificationBell`, `ProtectedRoute`).
4. **Removal of `@/` Alias & Barrel `index.js` Files:**
   - Every target file in Phase 2 and Phase 3 uses standard relative imports (`../../components/Spinner.jsx`).
   - `vite.config.js` keeps `@` untouched during Phases 2–3 only as passive config while legacy `src/features/` sits unimported, then deletes `resolve.alias` in Phase 4 right after removing `src/features/`.
5. **Forced Password Change (`mustChangePassword`) Strict Network Silence:**
   - When `user.mustChangePassword === true`, `ProtectedRoute` immediately redirects any authenticated route other than `/change-password` to `/change-password` before rendering child pages, and `CitizenLayout`/`AdminLayout`/`AgentLayout` skip rendering `<NotificationBell />`, guaranteeing zero `GET /notifications/*` or SSE `/notifications/stream` requests fire (Contract §0.9).
6. **Lightweight Cross-Component Notification Sync Without React Query:**
   - When `NotificationBell` receives an SSE `notification` event or marks items read, it dispatches `window.dispatchEvent(new CustomEvent("fastid:notifications-changed"))`. `Notifications.jsx` and `ApplicationDetail.jsx` listen in a 5-line `useEffect` to trigger their `refresh()`, preserving live UI updates with zero external cache library.

### 5.2 Risks & Concrete Mitigations

| # | Risk | Impact | Concrete Mitigation |
|---|---|---|---|
| 1 | **Race conditions on fast filter/page clicks** without React Query request cancellation | Old response overwrites newer table rows | Every `useEffect` fetch declares `let ignore = false;` and returns `() => { ignore = true; }`, ignoring late responses after unmount or dependency change. |
| 2 | **Translation key or interpolation regressions** when merging 30 JSON files (`common` + 14 features × 2 languages) into `ar.js` & `en.js` | Raw keys or broken `{count}` text shown in UI | Convert `{{var}}` to `{var}` systematically during Phase 2 generation and enforce 100% key parity + `{placeholder}` token parity in `scripts/checkLocales.mjs`. |
| 3 | **Mock code leaking into production bundles** after removing dynamic `import("./mocks/browser")` | Larger production JS bundle or mock data active in prod | Guard `useMocks` with `(import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === "true") || import.meta.env.MODE === "demo"` so Vite statically constant-folds `false` in standard `vite build` (`MODE === "production"`) and tree-shakes `src/mock/*`. |
| 4 | **Phase 3 parallel workers editing shared files** (`locales`, `api`, `components`, `App.jsx`) | Merge/write collisions across swarm workers | Phase 2 builds and verifies 100% of `src/api/*`, `src/locales/*`, `src/mock/*`, `src/components/*`, `src/layouts/*`, and `src/App.jsx` upfront; Phase 3 workers have strict per-folder write boundaries audited by `verifier`. |
| 5 | **Concurrent file upload vs. draft `PATCH` in `Apply.jsx`** overwriting `application.attachments` | Uploaded document disappears in UI if autosave finishes later | Preserve functional state merge `setApplication((prev) => ({ ...updated, attachments: prev?.attachments || updated.attachments }))` on `updateDraftApplication` responses. |
| 6 | **`html5-qrcode` camera stream left open on route change** | Browser camera indicator stays active after leaving `/verify` | `QrScannerBox.jsx` tracks scanner state in `useRef` and calls `scanner.stop().catch(() => {})` inside `useEffect` cleanup on unmount and immediately upon decoding a QR token. |
