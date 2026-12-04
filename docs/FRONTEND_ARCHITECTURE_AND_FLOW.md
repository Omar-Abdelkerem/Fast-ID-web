# Fast ID Web — Complete Frontend Architecture, Files, Logic & Flow

This document explains every file, layer, state mechanism, and runtime flow in **`Fast-ID-web`** (React 18 + Vite 5 JavaScript SPA).

- **API Contract Reference:** [docs/Fast_ID_API_Contract.md](Fast_ID_API_Contract.md) (`v1.0.3-mvp`)
- **Teammate Quickstart:** [docs/FRONTEND_GUIDE.md](FRONTEND_GUIDE.md)

---

## 1. Tech Stack & Runtime Modes

| Layer | Library / Tool | Purpose |
|---|---|---|
| UI Framework | React 18 (`.jsx`, plain JS) + Vite 5 | Component rendering & bundling |
| Routing | `react-router-dom` v6 | Client-side routing, role guards, URL query/hash state |
| Server State | `@tanstack/react-query` v5 | API caching, invalidation, loading/error states, polling |
| HTTP Client | `axios` v1 | Cookie-based requests (`withCredentials: true`), envelope unwrapping, uploads, blob downloads |
| Forms & Validation | `react-hook-form` v7 + `zod` v3 (`@hookform/resolvers`) | Client validation + server field-error mapping |
| Styling | Tailwind CSS 3 + CSS custom properties | Navy/Royal Blue design system, RTL logical classes, class-based dark mode |
| i18n | `i18next` v24 + `react-i18next` v15 | Arabic (`ar`, `dir="rtl"` default) & English (`en`, `dir="ltr"`) |
| QR Code | `qrcode.react` v4 + `html5-qrcode` v2 | Rendering & scanning credential verification QR codes |
| API Mocking | MSW 2 (`msw`) | Browser-only fake API & in-memory DB when running without backend |

### The 4 Ways the App Can Run

| Mode | Command / Config | Data Source |
|---|---|---|
| **Local Dev (Mock Mode)** *(current default)* | `npm run dev` with `VITE_USE_MOCKS=true` in `.env` | MSW intercepts `/api/v1/*` in the browser and reads/writes `db` in RAM. |
| **Local Dev (Real Backend)** | `npm run dev` with `VITE_USE_MOCKS=false` & `VITE_DEV_PROXY_TARGET=http://localhost:<port>` | Vite proxies `/api/*` to the local NestJS backend; cookies & PostgreSQL handle everything. |
| **Static Demo Build** | `npm run build:demo` (`--mode demo`, runs [scripts/copy-404.mjs](../scripts/copy-404.mjs)) | Bundles MSW mocks into `dist/` so a static host (e.g., GitHub Pages) runs standalone with mock data. |
| **Production Build** | `npm run build` (e.g., Vercel) | **Zero mock code in `dist/`.** Requests go to `VITE_API_BASE_URL` or same-origin `/api/*` rewritten by [vercel.json](../vercel.json). |

---

## 2. Root Configuration & Tooling Files

| File | Responsibility |
|---|---|
| [index.html](../index.html) | Sets `<html lang="ar" dir="rtl">`, loads Google Fonts (`Cairo`, `Readex Pro`, `Material Icons`), and runs a tiny inline pre-paint script reading `localStorage.theme` so dark mode never flashes light on reload. |
| [package.json](../package.json) | Scripts: `dev`, `build`, `build:demo`, `postbuild:demo`, `lint`, `check:i18n`, `preview`. Lists approved dependencies only. |
| [vite.config.js](../vite.config.js) | Sets `base` from `VITE_BASE_PATH` (default `/`), aliases `@` → `src/`, and proxies `/api` to `VITE_DEV_PROXY_TARGET` only when set. |
| [tailwind.config.js](../tailwind.config.js) | Enables `darkMode: "class"`, scans `index.html` + `src/**/*.{js,jsx}`, defines design tokens (`navy`, `blue`, `blue-dark`, `sky`, `page`, `muted`, `line`, `success*`, `warning*`, `danger*`) plus backward-compatible aliases (`espresso`, `cream`, `terracotta`, `terracotta-dark`, `tan`, `beige`). |
| [postcss.config.js](../postcss.config.js) | Registers Tailwind CSS and Autoprefixer. |
| [eslint.config.js](../eslint.config.js) | Flat ESLint 9 config for React 18 browser files (`src/**`) and Node ESM scripts (`*.config.js`, `scripts/**`). |
| [.env.example](../.env.example) / `.env` | Defines `VITE_API_BASE_URL`, `VITE_USE_MOCKS`, and `VITE_DEV_PROXY_TARGET`. `.env` is gitignored. |
| [vercel.json](../vercel.json) | Rewrites `/api/:path*` to `https://fast-id-api.vercel.app/api/:path*` and falls back all other routes to `/index.html` for SPA routing. |
| [scripts/check-locales.mjs](../scripts/check-locales.mjs) | `npm run check:i18n` — flattens `ar` and `en` JSON files for `common` and all `src/features/*/locales/`, ensuring identical keys and non-empty strings. |
| [scripts/copy-404.mjs](../scripts/copy-404.mjs) | Copies `dist/index.html` to `dist/404.html` after `npm run build:demo` for static-host SPA deep links. |
| [.github/workflows/ci.yml](../.github/workflows/ci.yml) | Runs on pushes & PRs to `main`: `npm ci` → `npm run lint` → `npm run check:i18n` → `npm run build`. |
| [.github/pull_request_template.md](../.github/pull_request_template.md) | Standard PR checklist for teammates. |
| [public/mockServiceWorker.js](../public/mockServiceWorker.js) | Generated MSW v2 service worker script registered in browser when mock mode is active. |

---

## 3. Application Boot & Request Lifecycle

```text
1. index.html
   └─ Inline script applies `.dark` class from localStorage before first paint
2. src/main.jsx
   ├─ Initializes i18next (src/i18n/index.js) & global CSS (src/index.css)
   ├─ IF (DEV && VITE_USE_MOCKS==="true") OR MODE==="demo":
   │     dynamically imports src/mocks/browser.js -> worker.start()
   └─ Mounts React tree:
        RootErrorBoundary -> QueryClientProvider -> ToastProvider -> BrowserRouter -> App
3. src/App.jsx
   ├─ Auto-discovers all src/features/*/routes.jsx via import.meta.glob
   ├─ Wraps tree in <AuthProvider onNotify={...}>
   └─ On AuthProvider mount: calls GET /api/v1/auth/me (skipGlobalHandlers: true)
        ├─ 200 -> sets user in React state
        └─ 401 -> user = null (guest mode)
4. Route Rendering
   ├─ Evaluates layout ("public" | "citizen" | "admin" | "agent" | "shared")
   ├─ Wraps protected routes in <RequireAuth> or <RequireRole>
   └─ Inside layout, renders page + OptionalNotificationBell + OptionalDevRoleSwitcher
```

---

## 4. Foundation Layers (`src/`)

### 4.1 Core Libraries (`src/lib/`)

| File | Key Exports | Logic & Contract Rules |
|---|---|---|
| [src/lib/api.js](../src/lib/api.js) | `apiGet`, `apiPost`, `apiPatch`, `apiDelete`, `apiUpload`, `apiDownload`, `getApiUrl`, `ApiError`, `registerApiHandlers` | • `baseURL = "${VITE_API_BASE_URL \|\| ""}/api/v1"`, `withCredentials: true`, `timeout: 30s` (`120s` for uploads).<br>• Drops `undefined`/`null`/`""` query params; joins arrays with commas; turns booleans into `"true"`/`"false"`.<br>• Sends `Content-Type: application/json` (`{}` when bodyless) on JSON writes (`POST`/`PATCH`/`DELETE`), and omits `Content-Type` on `FormData` uploads so the browser sets `multipart/form-data; boundary=...`.<br>• Unwraps `{ success: true, data, meta? }` envelopes.<br>• `apiDownload` parses `filename="..."` and RFC 5987 `filename*=UTF-8''...` headers and parses JSON error envelopes from error `Blob` responses.<br>• Normalizes failures to `ApiError { code, message, field, details, status, retryAfter }` and dispatches global handlers (`401 UNAUTHENTICATED`, `403 PASSWORD_CHANGE_REQUIRED`, `403 ACCOUNT_DISABLED`, `429 RATE_LIMITED`) unless `skipGlobalHandlers: true`. |
| [src/lib/auth.jsx](../src/lib/auth.jsx) | `AuthProvider`, `useAuth`, `getRoleHome`, `resolveRedirect`, `RequireAuth`, `RequireRole` | • Holds `user` strictly in React state (never stores auth tokens in `localStorage`/`sessionStorage`).<br>• Exposes `login`, `register`, `logout` (clears React Query cache), `refreshUser`, `hasRole`.<br>• `getRoleHome`: `CITIZEN` → `/applications`, `ADMIN` → `/admin`, `AGENT` → `/agent/deliveries`.<br>• `resolveRedirect(from, role)`: allows `from` only if it is a safe single-slash internal path permitted for `role`.<br>• Enforces `user.mustChangePassword`: redirects every route except `/change-password` to `/change-password`. |
| [src/lib/errors.js](../src/lib/errors.js) | `getErrorMessage`, `applyServerErrors` | • Translates `errors.<error.code>` via `i18next` with fallback to `common:errors.UNKNOWN` (never shows raw `error.message`).<br>• Maps `error.details` or `error.field` onto `react-hook-form` via `setError`, renaming server dot-paths using `fieldMap`. |
| [src/lib/format.js](../src/lib/format.js) | `formatDate`, `formatDateTime`, `formatMoney`, `maskNationalId` | • Formats dates/times in `Africa/Cairo` (`ar-EG` / `en-EG`).<br>• Converts piastres (`amount / 100`) to `EGP` with `Intl.NumberFormat`.<br>• `maskNationalId` returns `29**********45` (first 2 + 10 asterisks + last 2). |

### 4.2 Internationalization (`src/i18n/`)

- [src/i18n/index.js](../src/i18n/index.js):
  - Loads [ar/common.json](../src/i18n/locales/ar/common.json) and [en/common.json](../src/i18n/locales/en/common.json) as the `common` namespace.
  - Auto-loads every `src/features/*/locales/{ar,en}.json` using `import.meta.glob` under namespace `<feature>`.
  - Sets `fallbackNS` across all loaded namespaces so `t("errors.<CODE>")` works anywhere.
  - Default language is `ar` (`dir="rtl"`), persisted under `localStorage` (`fastid_lang`), updating `document.documentElement.lang` and `document.documentElement.dir` on every switch.
- [src/i18n/useLocalized.js](../src/i18n/useLocalized.js): exports `useLocalized()` (`localize({ ar, en })` → active language string), re-exported from `@/components`.

### 4.3 Shared UI Kit & Styling (`src/components/`, `src/index.css`, `src/styles/`)

- [src/index.css](../src/index.css): Global base styles, `Readex Pro` + `Cairo` fonts, `.btn*`, `.input`/`.select`/`.textarea`, `.label`, `.field-error`, `.card`, `.badge`, `.table`, `.page-title`, `.link`, `.ltr-value` (`direction: ltr; unicode-bidi: isolate`), `.brand-gradient`, `prefers-reduced-motion`, and dark-mode overrides.
- [src/styles/fid-dark.css](../src/styles/fid-dark.css): Shared dark-mode CSS variables and utility overrides for features wrapped in `.fid-theme`.
- [src/components/index.js](../src/components/index.js) exports:
  - `Spinner`, `PageHeader`, `EmptyState`, `ErrorState`, `Pagination`
  - `StatusBadge` (WCAG AA pills supporting both `status.<kind>.<VALUE>` and flat `status.<VALUE>` keys, even when `kind` is omitted)
  - `Modal` (focus trap, `Escape`/backdrop close, focus restore), `ConfirmDialog`, `FormField` (`aria-describedby` + `aria-invalid`)
  - `LanguageSwitcher`, `ThemeSwitcher` (persists `"dark"`/`"light"` in `localStorage.theme`), `ToastProvider` + `useToast`, `useLocalized`
  - Plus [BrandLogo.jsx](../src/components/BrandLogo.jsx) (`Fast [ID]` mark) and dev-only [DevUiPage.jsx](../src/components/DevUiPage.jsx) (`/dev/ui`).

### 4.4 Layouts & Fallback Pages (`src/layouts/`, `src/pages/`)

- [src/layouts/navRegistry.js](../src/layouts/navRegistry.js): Collects `nav` arrays exported from `src/features/*/routes.jsx`, filters by layout (`shared` items appear in all 3 authenticated shells), and sorts by `order`.
- [src/layouts/PublicLayout.jsx](../src/layouts/PublicLayout.jsx): Header (`Fast [ID]`, `Services`, `Verify`, `ThemeSwitcher`, `LanguageSwitcher`, Auth/Dashboard button), session-dismissible announcement banner (`GET /settings`), support footer, and `OptionalDevRoleSwitcher`.
- [src/layouts/SidebarShell.jsx](../src/layouts/SidebarShell.jsx) (used by [CitizenLayout.jsx](../src/layouts/CitizenLayout.jsx) and [AdminLayout.jsx](../src/layouts/AdminLayout.jsx)): Dark Navy sidebar (`#232963`) on desktop + slide-over drawer on mobile, Royal Blue active pills, user menu (`Profile`, `Change Password`, `Logout`).
- [src/layouts/AgentLayout.jsx](../src/layouts/AgentLayout.jsx): Mobile-first top header + fixed bottom tab bar.
- [src/layouts/SharedLayout.jsx](../src/layouts/SharedLayout.jsx): Picks `AdminLayout`, `AgentLayout`, or `CitizenLayout` based on `user.role`.
- [src/layouts/OptionalNotificationBell.jsx](../src/layouts/OptionalNotificationBell.jsx): Lazy-discovers `src/features/notifications/NotificationBell.jsx` and mounts it **only when `user && !user.mustChangePassword`** (all sidebar/bottom nav links are also hidden during `mustChangePassword` to prevent `403 PASSWORD_CHANGE_REQUIRED` loops).
- [src/layouts/OptionalDevRoleSwitcher.jsx](../src/layouts/OptionalDevRoleSwitcher.jsx): Dynamically imports `DevRoleSwitcher` only in dev mock mode or demo mode.
- Fallback pages (`src/pages/`): [RootErrorBoundary.jsx](../src/pages/RootErrorBoundary.jsx), [ForbiddenPage.jsx](../src/pages/ForbiddenPage.jsx) (403), [NotFoundPage.jsx](../src/pages/NotFoundPage.jsx) (404), and [DevLoginPage.jsx](../src/pages/DevLoginPage.jsx) (`/dev/login`).

---

## 5. How the Mock Layer Works (`src/mocks/`)

When `VITE_USE_MOCKS=true` (or `npm run build:demo`), MSW intercepts HTTP calls in browser memory — **no server or SQL database runs**:

| File | Role |
|---|---|
| [src/mocks/browser.js](../src/mocks/browser.js) | Creates MSW `setupWorker(...handlers)`. |
| [src/mocks/store.js](../src/mocks/store.js) | Holds the in-memory `db` object (`users`, `services`, `adminServices`, `applications`, `credentials`, `deliveries`, `notifications`, `auditLogs`, `settings`), `nextId()`, and `localStorage.mockRole` session state. Resets on page refresh. |
| [src/mocks/fixtures.js](../src/mocks/fixtures.js) | Fixed `mockUsers` (`CITIZEN`, `ADMIN`, `AGENT`), `otherAgents`, all 27 Egyptian `governorates` (`mockGovernorates`), `mockSettings`, and 3 baseline services (`national-id`, `driving-license`, `birth-certificate`). |
| [src/mocks/helpers.js](../src/mocks/helpers.js) | `ok(data, { meta, status })`, `fail(code, message, status, { field, details })`, and `paginate(request, items)`. |
| [src/mocks/handlers.js](../src/mocks/handlers.js) | Auto-imports all `src/features/*/mocks.js` **first**, seeds fallback services if `db.adminServices`/`db.services` are still empty, and registers foundation fallback handlers **last** (`/auth/*`, `/reference/governorates`, `/settings`, `/services`, `/admin/services`, `/admin/staff`, `/health`). |
| [src/mocks/DevRoleSwitcher.jsx](../src/mocks/DevRoleSwitcher.jsx) | Footer bar letting developers switch instantly between Citizen, Admin, Agent, and Guest. |

---

## 6. Complete Feature Map (`src/features/` — 14 Modules)

Every feature is self-contained with its own `routes.jsx`, `api.js`, `mocks.js`, `locales/{ar,en}.json`, `pages/`, and `components/`.

### Public & Shared Features

1. **`catalog`** (`src/features/catalog/`) — Public service browsing
   - **Routes:** `/` (`LandingPage`), `/services` (`CatalogPage`), `/services/:serviceId` (`ServiceDetailPage`)
   - **API:** `GET /services` (optional `category`), `GET /services/:id`
   - **Flow:** Displays published services with category filtering, fees, SLA days, required documents, and CTA to start applying (`/apply/:serviceId`).

2. **`auth`** (`src/features/auth/`) — Account lifecycle
   - **Routes:** `/login`, `/register`, `/forgot-password`, `/reset-password` (public); `/change-password`, `/profile` (shared)
   - **API:** `POST /auth/login` & `POST /auth/register` (via `useAuth()`), `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/change-password`, `PATCH /auth/me`
   - **Flow:** Citizen registration validates Egyptian National ID structure, phone, and password rules (`utils.js`); login redirects via `resolveRedirect(from, role)` or forces `/change-password` if `mustChangePassword` is true.

3. **`verify`** (`src/features/verify/`) — Public credential verification
   - **Routes:** `/verify` (`VerifyPage`), `/verify/:qrToken` (`VerifyResultPage`)
   - **API:** `GET /verify/:qrToken`
   - **Flow:** Accepts a scanned QR link or manually pasted token (`extractToken`), queries the public verification endpoint, and displays validity (`ACTIVE` / `REVOKED` / `EXPIRED`), masked holder name, credential number, and dates.

4. **`notifications`** (`src/features/notifications/`) — Real-time & polled alerts
   - **Routes:** `/notifications` (`NotificationsPage`, shared layout) + top-bar [NotificationBell.jsx](../src/features/notifications/NotificationBell.jsx)
   - **API:** `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/:id/read`, `POST /notifications/read-all`, SSE `GET /notifications/stream`
   - **Flow:** In real-API mode, opens an `EventSource` with `withCredentials: true`; on incoming `notification` events it increments unread count, prepends to dropdown cache, shows a toast, and invalidates `["notifications"]` + `["applications"]`. Falls back automatically to 30-second polling in mock mode or on stream error. Clicking a notification routes to `/applications/:id` or `/agent/deliveries/:id`.

### Citizen Features

5. **`apply`** (`src/features/apply/`) — 4-step application wizard
   - **Routes:** `/apply/:serviceId` (`ApplyPage`, citizen layout)
   - **API:** `GET /services/:serviceId`, `GET /reference/governorates`, `GET /applications?serviceId=...&status=...`, `POST /applications`, `GET /applications/:id`, `PATCH /applications/:id`, `POST/DELETE .../attachments`, `POST .../payment/mock`, `POST .../submit`, `DELETE /applications/:id`
   - **Flow:**
     1. **Bootstrap & Draft-Resume:** Fetches service definition and checks active applications for that `serviceId`. If an active `DRAFT` exists, resumes it; if a non-draft active application exists, redirects to `/applications/:id`; otherwise calls `POST /applications` to create a `DRAFT`.
     2. **Step 1 (`DynamicForm`):** Builds a runtime Zod schema (`buildFormSchema.js`) from `service.formSchema.fields` (`TEXT`, `TEXTAREA`, `NUMBER`, `DATE`, `SELECT`, `CHECKBOX`) and saves answers via `PATCH`.
     3. **Step 2 (`DocumentsStep`):** Uploads files via `apiUpload` (`FormData`) with progress %, client MIME/size hints, and replacement/delete support.
     4. **Step 3 (`DeliveryAddressStep`):** Collects governorate, city, address line, phone, and notes.
     5. **Step 4 (`ReviewSubmitStep`):** Runs demo payment (`POST .../payment/mock`) if `payment.status === "UNPAID"`, then submits (`POST .../submit`) and redirects to tracking. Step number syncs with `#step-1`..`#step-4` hash.

6. **`applications`** (`src/features/applications/`) — Citizen application tracking
   - **Routes:** `/applications` (`ApplicationsPage`), `/applications/:applicationId` (`ApplicationDetailPage`)
   - **API:** `GET /applications`, `GET /applications/:id`, `POST /applications/:id/cancel`, `GET /services/:id`, `GET /applications/:id/attachments/:attachmentId/file` (blob open in new tab)
   - **Flow:** Lists applications with status/service filters and pagination in URL search params. Detail view shows `StatusTimeline`, `AnswersTable`, authenticated blob file links, `DeliveryCard` (exposing the 6-digit `deliveryCode` + agent info when `OUT_FOR_DELIVERY`), "Continue draft" → `/apply/:serviceId`, or "Cancel" while `SUBMITTED`.

7. **`credentials`** (`src/features/credentials/`) — Citizen digital wallet & QR cards
   - **Routes:** `/credentials` (`CredentialsPage`)
   - **API:** `GET /credentials`
   - **Flow:** Displays issued credentials (`CredentialCard`) with status badge, credential number, expiry, and `QRCodeSVG` encoding `<origin>/verify/<qrToken>`.

### Admin Features

8. **`admin-dashboard`** (`src/features/admin-dashboard/`) — Overview & system settings
   - **Routes:** `/admin` (`DashboardPage`), `/admin/settings` (`SettingsPage`)
   - **API:** `GET /admin/stats`, `GET /settings`, `PATCH /admin/settings`
   - **Flow:** Shows counts by application status, overdue count, delivery breakdown (`BarList`), unassigned deliveries, and 30-day average decision hours. Settings edits `supportEmail`, `supportPhone`, and bilingual `announcement` banner.

9. **`admin-review`** (`src/features/admin-review/`) — Application review queue & decisions
   - **Routes:** `/admin/applications` (`ReviewQueuePage`), `/admin/applications/:applicationId` (`ReviewDetailPage`)
   - **API:** `GET /admin/applications`, `GET /admin/applications/export` (CSV `apiDownload`), `GET /admin/applications/:id`, `GET /admin/services/:id/versions/:version`, `POST .../start-review`, `POST .../approve`, `POST .../reject`, `POST /admin/credentials/:id/revoke`, `fetchAttachment`
   - **Flow:** Staff filter/search queue and export filtered CSVs. On a detail page, admin loads the frozen `serviceVersion` schema to label answers, previews uploaded attachments securely via `apiDownload` + `URL.createObjectURL`, moves `SUBMITTED` → `UNDER_REVIEW`, then either **Approves** (issuing credential + creating delivery) or **Rejects** (`reasonCode` + citizen-visible `reason`), or revokes an active credential.

10. **`admin-services`** (`src/features/admin-services/`) — Service catalog & form builder
    - **Routes:** `/admin/services` (`ServicesListPage`), `/admin/services/new` & `/admin/services/:serviceId` (`ServiceEditorPage`)
    - **API:** `GET /admin/services`, `GET /admin/services/:id`, `GET /admin/services/:id/versions/:version`, `POST /admin/services`, `PATCH /admin/services/:id`, `POST .../publish`, `POST .../unpublish`, `DELETE /admin/services/:id`
    - **Flow:** Manages service drafts (`BasicsSection`, `RequiredDocumentsSection`, `FormFieldsSection`, `LocalizedInputs`) validated with `schema.js`, live definition preview (`DefinitionView`), immutable version inspection (`VersionsDrawer`), and publish/unpublish/delete actions.

11. **`admin-deliveries`** (`src/features/admin-deliveries/`) — Delivery dispatch & reassignment
    - **Routes:** `/admin/deliveries` (`DeliveriesPage`)
    - **API:** `GET /admin/deliveries`, `GET /admin/deliveries/:id`, `POST /admin/deliveries/:id/assign`, `GET /admin/staff?role=AGENT&isActive=true`
    - **Flow:** Filters deliveries (including unassigned), opens `DeliveryPanel` slide-over, and assigns/reassigns an active `AGENT` via `AssignModal`.

12. **`admin-people`** (`src/features/admin-people/`) — Staff & citizen directory
    - **Routes:** `/admin/staff` (`StaffPage`), `/admin/citizens` (`CitizensPage`)
    - **API:** `GET/POST /admin/staff`, `PATCH /admin/staff/:id`, `GET /admin/citizens`, `PATCH /admin/citizens/:id`
    - **Flow:** Admin creates staff (`ADMIN` or `AGENT` with governorate + temporary password forcing password change on first login), updates staff details/active status, and activates/deactivates citizen accounts.

13. **`audit-logs`** (`src/features/audit-logs/`) — Append-only audit trail
    - **Routes:** `/admin/audit-logs` (`AuditLogsPage`)
    - **API:** `GET /admin/audit-logs`
    - **Flow:** Paginated log viewer filtered by action, entity type, entity ID, actor ID, and date range (`from`/`to`).

### Delivery Agent Feature

14. **`agent`** (`src/features/agent/`) — Mobile-first field delivery workflow
    - **Routes:** `/agent/deliveries` (`DeliveriesPage`), `/agent/deliveries/:deliveryId` (`DeliveryDetailPage`)
    - **API:** `GET /agent/deliveries`, `GET /agent/deliveries/:id`, `POST .../start`, `POST .../deliver`, `POST .../fail`
    - **Flow:** Agent views active (`ASSIGNED` / `OUT_FOR_DELIVERY`), failed, or delivered items. Tapping **Start delivery** moves the item to `OUT_FOR_DELIVERY` (which generates the 6-digit `deliveryCode` visible only to the citizen). At handover, the agent enters the citizen's 6-digit code in `CodeEntry` (`POST .../deliver`) to complete delivery (locked after 5 wrong attempts) or submits `FailForm` (`CITIZEN_UNAVAILABLE`, `WRONG_ADDRESS`, `CITIZEN_REFUSED`, `OTHER`) to return the application to `APPROVED` for reassignment.

---

## 7. End-to-End Lifecycle Flow

```mermaid
flowchart LR
  C1["Citizen: Browse /services & Register"] --> C2["Apply Wizard (/apply/:serviceId): Form -> Docs -> Address -> Mock Pay -> Submit"]
  C2 -->|"status: SUBMITTED"| A1["Admin Queue (/admin/applications): Start Review"]
  A1 -->|"status: UNDER_REVIEW"| A2{"Approve or Reject"}
  A2 -->|"Reject"| R1["Citizen notified with reason (final)"]
  A2 -->|"Approve"| A3["Issues Credential + Creates Delivery"]
  A3 --> D1["Admin Assigns Agent (/admin/deliveries)"]
  D1 -->|"status: ASSIGNED"| G1["Agent Starts Delivery (/agent/deliveries/:id)"]
  G1 -->|"OUT_FOR_DELIVERY + 6-digit code shown to Citizen"| G2["Handover: Citizen gives 6-digit code to Agent"]
  G2 -->|"Valid code"| D2["status: DELIVERED"]
  G2 -->|"Failed attempt"| D1
  D2 --> V1["Public QR Verification (/verify/:qrToken)"]
```

---

## 8. Switching From Frontend Mock Mode to Live Backend

1. **Local `.env`:**
   ```env
   VITE_API_BASE_URL=
   VITE_USE_MOCKS=false
   VITE_DEV_PROXY_TARGET=http://localhost:3000
   ```
   Restart `npm run dev` — MSW will not start, and Vite will proxy `/api/v1/*` directly to your backend.
2. **Production Deployment (Vercel):**
   - Deploy with `npm run build` (MSW is automatically omitted).
   - Ensure [vercel.json](../vercel.json) rewrites `/api/:path*` to your live backend URL (or set `VITE_API_BASE_URL` if using cross-origin cookies with `SameSite=None; Secure`).
