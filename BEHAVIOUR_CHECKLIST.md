# Fast ID Web — Behaviour Preservation Checklist (`v1.0.3-mvp`)

This checklist defines **every user-facing, security, accessibility, and API contract behaviour** in `Fast-ID-web` that **must be preserved identically** during the beginner-React simplification & restructure. Every checkbox (`- [ ]`) must be verified before the rewrite is signed off.

> **Reference authority:** `docs/Fast_ID_API_Contract.md` (`v1.0.3-mvp`) and the baseline `src/` implementation.
>
> **Session 2 note:** written by the interrupted swarm run; spot-checked in session 2 against `lib/api.js`, `lib/auth.jsx`, `App.jsx` and `ApplicationsPage.jsx` and found accurate. Each page's lines are re-checked against the old page before that page is rewritten. Accepted deviations are listed in `REFACTOR_PLAN.md` ("Session 2 review", items 8 and 11): filters/pages move from the URL into component state, and React Query auto-refetch/retry is dropped.

---

## 1. Global & Shell Behaviours

### 1.1 Session Cookie, Auth Bootstrap & Zero Token Storage
- [ ] **Base URL from environment only:** All API requests target `${VITE_API_BASE_URL.replace(/\/+$/, "")}/api/v1` (never hardcoded to a domain or port).
- [ ] **Cookie-based sessions (`fid_session`):** Every Axios/fetch request and SSE `EventSource` sends credentials (`withCredentials: true`).
- [ ] **Zero client token storage:** No JWT, session token, or `Authorization` header is ever stored in `localStorage`, `sessionStorage`, JS memory, or URL parameters (`localStorage` is used **only** for UI preferences: `theme` and language).
- [ ] **Silent session bootstrap on mount:** On app startup, `AuthContext` calls `GET /api/v1/auth/me` with global error handlers skipped (`skipGlobalHandlers: true`):
  - If `200`, stores `data` (`User`) in auth state.
  - If `401` or network error, sets `user = null` **without** redirecting public visitors to `/login`.
  - Keeps `isLoading = true` until `GET /auth/me` settles so protected routes render a loading spinner rather than flashing `/login`.

### 1.2 HTTP Client, Envelope Unwrapping & Data Formatting
- [ ] **Uniform JSON envelope unwrapping:** Every JSON API call validates `payload.success === true && "data" in payload` and returns `{ data, meta }` (when `meta` is present) or `{ data }`; malformed payloads throw `ApiError({ code: "INVALID_RESPONSE" })`.
- [ ] **Write request `Content-Type` compliance (§0.2):**
  - `POST`, `PATCH`, and `DELETE` send `Content-Type: application/json` (bodyless writes send `{}` with `application/json` so `415 UNSUPPORTED_MEDIA_TYPE` is never triggered).
  - `PUT` is never used anywhere.
  - Multipart uploads (`POST /applications/:id/attachments`) pass `FormData` **without** manually setting `Content-Type` so the browser appends the `multipart/form-data; boundary=...` header automatically, with a `120000 ms` timeout and `onUploadProgress` percentage (`0–100`).
- [ ] **Query parameter serialization (§0.16):** Arrays serialize as comma-separated strings (`status=SUBMITTED,UNDER_REVIEW`), booleans serialize as literal `"true"` / `"false"`, and `undefined`, `null`, or `""` parameters are omitted.
- [ ] **Authenticated binary/CSV download & Blob error parsing:**
  - `GET` downloads (`responseType: "blob"`, `Accept: "*/*"`) extract filenames from `Content-Disposition`, supporting RFC 5987 UTF-8 `filename*=UTF-8''...` (for Arabic filenames) and quoted/unquoted `filename=...`, sanitizing `/` and `\` to `_`.
  - When a `responseType: "blob"` request fails (`4xx`/`5xx`), the client reads `await blob.text()`, parses the JSON error envelope `{ success: false, error: { code, message, field, details } }`, and dispatches global/local error handlers identically to JSON endpoints.
- [ ] **Error code translation rule (§0.3):** The UI branches strictly on `error.code` (and `error.details[].code` / `field`) and **never** displays raw English `error.message` strings from the server to end users; unknown codes fall back to localized `errors.UNKNOWN` (or `errors.NETWORK_ERROR` when `error.response` is absent).
- [ ] **Forward-compatible reads (§0.1):** Unknown response properties are ignored, and unknown enum values on read (`ApplicationStatus`, `DeliveryStatus`, `Credential.status`, `AuditAction`, `NotificationType`) render safely using fallback styling/raw enum text instead of crashing.
- [ ] **Timestamps, money & national ID masking (§0.6, §0.12, §0.20):**
  - Client never sends server-owned timestamps (`createdAt`, `updatedAt`, `submittedAt`, `decidedAt`, `paidAt`, `issuedAt`, `deliveredAt`, `dueAt`, `readAt`).
  - Dates and datetimes format in `Africa/Cairo` timezone using `ar-EG` / `en-EG` locale (`formatDate`, `formatDateTime`).
  - `Money` (`{ amount, currency: "EGP" }`) converts piastres to EGP (`amount / 100`) with 2 decimal digits (`formatMoney`).
  - Masked national IDs display first 2 digits + 10 asterisks + last 2 digits (`29**********45`).

### 1.3 Global HTTP Error Reactions (`401`, `403`, `429`)
- [ ] **`401 UNAUTHENTICATED`:** Clears authenticated user state and cached data, and redirects (`replace: true`) to `/login?from=<encodeURIComponent(pathname + search)>` whenever not already on `/login`.
- [ ] **`403 PASSWORD_CHANGE_REQUIRED` & `user.mustChangePassword`:**
  - If `user.mustChangePassword === true` on session restore or login, or if any authenticated request returns `403 PASSWORD_CHANGE_REQUIRED`, navigates (`replace: true`) to `/change-password`.
  - **Zero background queries or SSE while `mustChangePassword` is true:** `NotificationBell` is **not mounted** (no `GET /notifications/unread-count` polling and no `/notifications/stream` `EventSource`), and sidebar/drawer/bottom-tab navigation items are hidden (leaving only `/change-password` and `Logout`), preventing `403 PASSWORD_CHANGE_REQUIRED` loops.
  - Authenticated shells display a prominent warning banner (`nav.passwordChangeRequiredBanner`) while `mustChangePassword` is true.
- [ ] **`403 ACCOUNT_DISABLED`:** Clears authenticated user state, shows an error toast (`errors.ACCOUNT_DISABLED`), and navigates (`replace: true`) to `/login`.
- [ ] **`429 RATE_LIMITED`:** Parses the `Retry-After` response header (integer seconds or HTTP-date delta) and displays an error toast: `errors.RATE_LIMITED_WITH_WAIT` with `{{seconds}}` when `retryAfter > 0`, or `errors.RATE_LIMITED` otherwise.

### 1.4 Route Guards, Safe Redirects & Fallbacks
- [ ] **Role home mapping (`getRoleHome`):**
  - `CITIZEN` -> `/applications`
  - `ADMIN` -> `/admin`
  - `AGENT` -> `/agent/deliveries`
- [ ] **Open-redirect & role-mismatch protection (`resolveRedirect(from, role)`):**
  - Rejects missing/non-string values, paths not starting with `/`, protocol-relative `//...`, paths containing `\`, and auth-only paths (`/login`, `/register`, `/forgot-password`, `/reset-password`), falling back to `getRoleHome(role)`.
  - Restricts `/admin*` to `ADMIN`, `/agent*` to `AGENT`, and `/applications*`, `/apply*`, `/credentials*` to `CITIZEN`; allows `/`, `/services*`, `/verify*`, `/profile*`, `/change-password*`, `/notifications*` for any authenticated role.
- [ ] **Protected route & role guard (`ProtectedRoute` / `RequireAuth` / `RequireRole`):**
  - Shows a centered loading spinner while initial auth bootstrap is in progress.
  - Unauthenticated access redirects (`replace: true`) to `/login?from=<encodeURIComponent(pathname + search)>`.
  - Authenticated user with `mustChangePassword: true` visiting any protected route other than `/change-password` redirects (`replace: true`) to `/change-password`.
  - Authenticated user lacking the route's allowed role (`CITIZEN`, `ADMIN`, `AGENT`) renders the 403 `Forbidden` view inside their role shell (`SharedLayout`) without firing unauthorized page queries.

### 1.5 Bilingual i18n (Arabic RTL Default + English LTR)
- [ ] **Arabic RTL default:** Initial `<html>` has `lang="ar" dir="rtl"`; default language is `"ar"` unless `"en"` was saved in `localStorage` (`fastid_lang`).
- [ ] **Instant language switching:** Toggling `LanguageSwitcher` switches between `"ar"` and `"en"`, updates `document.documentElement.lang` (`"ar"` / `"en"`) and `document.documentElement.dir` (`"rtl"` / `"ltr"`), and persists the choice in `localStorage`.
- [ ] **Localized API objects (`{ ar, en }`):** Helper `localize(value)` returns `value[lang] || value.ar || value.en || ""` (and handles plain strings/`null` safely).
- [ ] **LTR isolation in RTL mode (`.ltr-value` / `dir="ltr"`):** Emails, phone numbers, 14-digit national IDs, masked national IDs, `APP-YYYY-XXXXXX` numbers, `CRD-...` numbers, service slugs, URLs, verification tokens, and 6-digit delivery codes isolate direction (`direction: ltr; unicode-bidi: isolate`) so punctuation/digits never invert in Arabic RTL.

### 1.6 Dark Mode, Brand Styling, Toasts & Accessibility
- [ ] **Zero-flash dark mode (`localStorage.theme`):**
  - Pre-paint inline `<script>` in `index.html` checks `localStorage.getItem("theme") === "dark"` and adds class `dark` to `<html>` before first paint.
  - `ThemeSwitcher` toggles `document.documentElement.classList.toggle("dark", nextDark)`, sets `aria-pressed`, updates localized `aria-label`, and writes `"dark"` or `"light"` to `localStorage.theme` (ignoring storage errors in private mode).
- [ ] **Navy & Royal Blue design system:**
  - Preserves primary Navy `#232963` (`navy` / dark sidebar), Royal Blue `#4966F0` (`blue` / primary CTAs & active nav pills), light page `#F4F5FA`, dark page `#111533`, dark card `#1b2048`, `Cairo` + `Readex Pro` fonts, `.btn-*`, `.input`/`.select`/`.textarea`, `.card`, `.badge`, `.table`, `.brand-gradient`, focus-visible outlines (`#4966F0`), and `prefers-reduced-motion` CSS rules.
- [ ] **Toast notifications (`ToastContext`):**
  - Supports `toast.success(msg)`, `toast.error(msg)`, and `toast.info(msg)`.
  - Auto-dismisses after `5000 ms` with cleanup on unmount, plus a manual close button.
  - Uses `role="alert"` + `aria-live="assertive"` for error toasts and `role="status"` + `aria-live="polite"` for success/info toasts.
- [ ] **Accessible modals & dialogs (`Modal`, `ConfirmDialog`):**
  - Locks `document.body.style.overflow = "hidden"` while open, traps `Tab` / `Shift+Tab` focus inside the dialog, closes on `Escape` or backdrop click (disabled while an action `isLoading` is in progress in `ConfirmDialog`), and restores focus to the trigger element on close.
- [ ] **Skip-to-content link:** Every layout includes a keyboard-focusable skip link targeting `#main-content`.

### 1.7 Layouts, Navigation, Public Announcement Banner & Live `NotificationBell`
- [ ] **`PublicLayout`:**
  - Fetches `GET /api/v1/settings` (`skipGlobalHandlers: true`).
  - **Public announcement banner:** When `settings.announcement` is non-null, renders localized announcement text at the top of the page with a dismiss button; dismissal is remembered for the current browser tab session (keyed by `updatedAt` + announcement text so a newly updated announcement re-appears).
  - Header shows `BrandLogo` (linking to `/`), nav links (`/services`, `/verify`), `ThemeSwitcher`, `LanguageSwitcher`, and either `Login` + `Register` buttons (when anonymous) or `Go to my dashboard` linking to `getRoleHome(user.role)` (when authenticated).
  - Footer displays copyright plus `mailto:` `supportEmail` and `tel:` `supportPhone` from `GET /settings` when non-null.
- [ ] **`CitizenLayout` & `AdminLayout` (`SidebarShell`):**
  - Desktop sticky dark Navy (`#232963`) sidebar + mobile hamburger button opening a slide-over Navy drawer (auto-closes on route change, `Escape`, or backdrop click).
  - Citizen nav links: `/applications` ("My Applications"), `/credentials` ("My Credentials"), `/notifications` ("Notifications"), plus `/profile` and `Logout` in sidebar footer.
  - Admin nav links: `/admin` ("Dashboard"), `/admin/applications` ("Applications"), `/admin/services` ("Services"), `/admin/deliveries` ("Deliveries"), `/admin/staff` ("Staff"), `/admin/citizens` ("Citizens"), `/admin/audit-logs` ("Audit Logs"), `/admin/settings` ("Settings"), `/notifications` ("Notifications"), plus `/profile` and `Logout`.
  - Header user dropdown menu shows user initial avatar, `user.fullName`, localized role, `Profile` (hidden if `mustChangePassword`), `Change password`, and `Logout` (`POST /auth/logout` -> clears auth/cache -> navigates to `/login`).
- [ ] **`AgentLayout`:**
  - Mobile-first `max-w-2xl` container with sticky header (`BrandLogo`, `NotificationBell`, `ThemeSwitcher`, `LanguageSwitcher`, `Logout` button) and fixed bottom tab bar (`/agent/deliveries`, `/notifications`, `/profile`; replaced by `/change-password` only when `mustChangePassword` is true).
- [ ] **`SharedLayout`:** Renders `AdminLayout` for `ADMIN`, `AgentLayout` for `AGENT`, and `CitizenLayout` for `CITIZEN` on shared routes (`/profile`, `/change-password`, `/notifications`) and `403` fallback pages.
- [ ] **Live `NotificationBell` (`EventSource` + 30s polling fallback):**
  - Rendered in authenticated headers **only** when `isAuthenticated && user && !user.mustChangePassword`.
  - Fetches `GET /api/v1/notifications/unread-count` and displays red unread badge (`1`–`9`, or `"9+"` when `count > 9`; hidden when `0`).
  - In live API mode (when `EventSource` exists and mock mode is off), opens a single `new EventSource(getApiUrl("/notifications/stream"), { withCredentials: true })`:
    - On `event: notification`: parses `Notification` JSON, increments unread badge count, prepends deduplicated item into top-5 dropdown list, displays `toast.info(localize(incoming.title))`, and refreshes active notification/application views.
    - On `open` after a prior connection (reconnect): refetches `GET /notifications/unread-count` and notifications list (no `Last-Event-ID` replay per contract §6.6).
    - On `error` (or when running in mock mode / without `EventSource`): closes the `EventSource` and falls back to polling `GET /api/v1/notifications/unread-count` every **30 seconds** (`30_000 ms`).
  - Clicking the bell toggles a dropdown that fetches `GET /api/v1/notifications?page=1&pageSize=5`, closes on outside click or `Escape`, shows loading/error+retry/empty states, offers "Mark all as read" (`POST /api/v1/notifications/read-all`) when `unreadCount > 0`, marks an unread item read (`POST /api/v1/notifications/:id/read`) on click, navigates to `/applications/:id` (`entity.type === "APPLICATION"`) or `/agent/deliveries/:id` (`entity.type === "DELIVERY"`), and provides a "View all" link to `/notifications`.
- [ ] **Mock / Demo Role Switcher (`DevRoleSwitcher`):** When mock mode (`DEV && VITE_USE_MOCKS === "true"`, or `MODE === "demo"`) is active, renders a footer bar allowing instant switching between `CITIZEN`, `ADMIN`, `AGENT` (navigating to that role's home), and logged-out Guest (`/login`), and is completely absent in normal production builds.

---

## 2. Per-Page Behaviour Checklist

---

### Group A — Public Routes (`PublicLayout`)

#### A.1 `/` — Landing Page
- [ ] **Route, Layout & Allowed Roles:** Path `/`, wrapped in `PublicLayout`, accessible to anonymous visitors and all authenticated roles (`CITIZEN`, `ADMIN`, `AGENT`).
- [ ] **API Endpoints:** `GET /api/v1/services` (no query params) to display up to 3 featured published services.
- [ ] **Hero & Navigation CTA:**
  - Hero section with Navy-to-Royal-Blue gradient (`#232963` -> `#4966F0`), localized tagline, title, and promise.
  - Primary "Get Started" CTA links to `/register` when anonymous, or `getRoleHome(user.role)` when signed in; secondary "Browse Services" CTA links to `/services`.
- [ ] **How It Works & Featured Services States:**
  - Renders the 4-step process overview (`apply`, `review`, `issue`, `delivered`).
  - Featured services section shows `<Spinner />` while loading, inline `role="alert"` error message on failure, and up to 3 `ServiceCard` items (category badge, localized name & description, formatted fee or "Free" when `fee.amount === 0`, and `slaDays`) linking to `/services/:id`, plus an "All services" link to `/services`.

#### A.2 `/services` — Public Services Catalog
- [ ] **Route, Layout & Allowed Roles:** Path `/services`, wrapped in `PublicLayout`, accessible to anonymous visitors and all authenticated roles.
- [ ] **API Endpoints:** `GET /api/v1/services` with optional query param `category` (`IDENTITY` | `LICENSE` | `CIVIL_RECORD` | `OTHER`; omitted when "All" is selected).
- [ ] **Filtering & Client Search:**
  - Category filter group (`All`, `IDENTITY`, `LICENSE`, `CIVIL_RECORD`, `OTHER`) with `aria-pressed` active state that re-queries `GET /services`.
  - Client-side text search input filtering the returned list case-insensitively by `localize(service.name)`.
- [ ] **Loading, Error, Empty & Success States:**
  - Loading: `<Spinner />`.
  - Error: `<ErrorState />` with translated error and working `Retry` button.
  - Empty (no published services in category or no client search match): `<EmptyState />`.
  - Success: responsive grid of `ServiceCard` links to `/services/:serviceId` showing category badge, localized name, description, fee (`Free` if `amount === 0`, else `formatMoney`), and SLA days.

#### A.3 `/services/:serviceId` — Public Service Detail
- [ ] **Route, Layout & Allowed Roles:** Path `/services/:serviceId`, wrapped in `PublicLayout`, accessible to anonymous visitors and all authenticated roles.
- [ ] **API Endpoints:** `GET /api/v1/services/:serviceId`.
- [ ] **Role-Aware "Apply" CTA Behaviour:**
  - Anonymous user: renders "Apply" button linking to `/login?from=%2Fapply%2F<service.id>`.
  - Authenticated `CITIZEN`: renders "Apply" button linking to `/apply/<service.id>`.
  - Authenticated `ADMIN` or `AGENT`: hides the "Apply" button completely.
- [ ] **Loading, Error & Not-Found States:**
  - Loading: `<Spinner />`.
  - `404 SERVICE_NOT_FOUND` (unknown slug or unpublished service): renders friendly `<EmptyState />` with "Back to catalog" CTA (`/services`).
  - Other errors: `<ErrorState />` with `Retry`.
- [ ] **Success Display:** Shows back link to `/services`, category badge, localized `name` and `description`, `fee` ("Free" when `0`, else formatted EGP), `slaDays`, `validityYears` ("No expiry" when `null`, else years), required documents list (localized label, required/optional, uppercase MIME subtypes `JPEG, PNG, PDF`, max size in MB, or empty message when `[]`), and form questions list (`formSchema.fields` localized labels, or empty message when `[]`).

#### A.4 `/verify` — Public Credential Verification Entry
- [ ] **Route, Layout & Allowed Roles:** Path `/verify`, wrapped in `PublicLayout`, accessible to anonymous visitors and all authenticated roles.
- [ ] **API Endpoints:** None on entry (navigates to `/verify/:qrToken`).
- [ ] **Input Parsing, QR Scan & Validation:**
  - Accepts either a full verification URL (e.g. `https://.../verify/<qrToken>?...`) or a raw `qrToken`; `extractToken` trims input, strips `?query`/`#hash` and trailing slashes, and extracts the final path segment.
  - If camera QR scanning (`html5-qrcode`) is invoked, scanning a QR code extracts the token via the same parser, stops the camera stream cleanly on navigate/unmount, and falls back gracefully to manual text entry if camera permission is denied or unavailable.
  - Submitting empty input shows inline client validation error (`aria-invalid="true"`, `role="alert"`) without navigating.
  - Valid token navigates to `/verify/${encodeURIComponent(token)}`.

#### A.5 `/verify/:qrToken` — Public Credential Verification Result
- [ ] **Route, Layout & Allowed Roles:** Path `/verify/:qrToken`, wrapped in `PublicLayout`, accessible to anonymous visitors and all authenticated roles.
- [ ] **API Endpoints:** `GET /api/v1/verify/:qrToken` (no automatic retries on `4xx`).
- [ ] **Loading, Error & Not-Found States:**
  - Loading: `<Spinner />`.
  - `404 CREDENTIAL_NOT_FOUND`: renders dedicated not-found alert card with icon, message, and "Verify another card" button (`/verify`).
  - Other errors (including `429 RATE_LIMITED`): `<ErrorState />` with `Retry` (plus global rate-limit toast).
- [ ] **Success States (`ACTIVE` / `REVOKED` / `EXPIRED`):**
  - Displays distinct icon + heading + status banner (never relying on colour alone): valid green banner **only** when `valid === true` (`ACTIVE`), red banner when `REVOKED`, amber banner when `EXPIRED`.
  - Renders `credential.number` (`dir="ltr"` monospace), localized `credential.service.name`, server-masked `credential.holderName` (e.g. `Ahmed M. K.`), `issuedAt`, and `expiresAt` (or "No expiry" when `null`), plus a link back to `/verify`.

---

### Group B — Auth Routes (`PublicLayout`)

#### B.1 `/login` — Sign In
- [ ] **Route, Layout & Allowed Roles:** Path `/login`, wrapped in `PublicLayout`, public.
- [ ] **API Endpoints:** `POST /api/v1/auth/login` with body `{ identifier, password }` (`skipGlobalHandlers: true` so `401` stays inline on the form instead of triggering global redirect).
- [ ] **Client Validation Rules:**
  - `identifier`: required after trim, 1–254 chars (email for any role or 14-digit national ID for citizens), `dir="ltr"`.
  - `password`: required, 1–128 chars, rendered with show/hide toggle button (`aria-pressed`, localized `aria-label`).
- [ ] **Server Error Handling:**
  - `401 INVALID_CREDENTIALS`, `403 ACCOUNT_DISABLED`, `429 RATE_LIMITED`, or network error renders translated form-level `role="alert"` banner.
- [ ] **Success & Post-Login Redirect:**
  - Stores returned `User` in `AuthContext`.
  - If `user.mustChangePassword === true`, navigates (`replace: true`) immediately to `/change-password`.
  - Otherwise navigates (`replace: true`) to `resolveRedirect(searchParams.get("from"), user.role)`.
  - Includes links to `/forgot-password` and `/register`.

#### B.2 `/register` — Citizen Registration
- [ ] **Route, Layout & Allowed Roles:** Path `/register`, wrapped in `PublicLayout`, public.
- [ ] **API Endpoints:** `POST /api/v1/auth/register` (`skipGlobalHandlers: true`) with exact whitelisted body `{ fullName, nationalId, email, phone, password, preferredLanguage, acceptTerms }` (`confirmPassword`, `birthDate`, and `gender` are **never** sent in the request body).
- [ ] **Client Validation & Normalization Rules (§0.12, §1.1):**
  - `fullName`: trimmed, internal whitespace collapsed, 3–100 chars, at least 2 words, Unicode letters/spaces/`'`/`-`/`.` only.
  - `nationalId`: 14 digits; digit 1 is `2` or `3`; digits 2–7 form a real `YYMMDD` calendar date not in the future; digits 8–9 match valid Egyptian birth-governorate codes (`01–04`, `11–19`, `21–29`, `31–35`, `88`).
  - **Live National ID preview:** When `nationalId` is structurally valid, displays derived `birthDate` and localized `gender` (`MALE` when digit 13 is odd, `FEMALE` when even) below the input.
  - `email`: valid email format, max 254 chars.
  - `phone`: accepts `01XXXXXXXXX`, `+201XXXXXXXXX`, or `201XXXXXXXXX` (`010`/`011`/`012`/`015`), normalized to `01XXXXXXXXX` before sending.
  - `password`: 8–128 chars, at least one Unicode letter and one digit, must **not** contain the email local-part (case-insensitive, when local-part length ≥ 3) and must **not** contain `nationalId`; show/hide toggle included.
  - `confirmPassword`: must match `password`.
  - `preferredLanguage`: `"ar"` or `"en"` (defaults to active UI language).
  - `acceptTerms`: checkbox must be `true`.
- [ ] **Server Error Handling:**
  - Maps `error.field` and `error.details[]` (`VALIDATION_ERROR`, `INVALID_NATIONAL_ID`, `TERMS_NOT_ACCEPTED`) to inline field errors, and displays `409 NATIONAL_ID_ALREADY_REGISTERED` / `409 EMAIL_ALREADY_REGISTERED` with translated messages.
- [ ] **Success State:** Stores returned `User` in `AuthContext` (session cookie set by `201`), shows success toast, and navigates (`replace: true`) to `/applications`.

#### B.3 `/forgot-password` — Request Password Reset
- [ ] **Route, Layout & Allowed Roles:** Path `/forgot-password`, wrapped in `PublicLayout`, public.
- [ ] **API Endpoints:** `POST /api/v1/auth/forgot-password` with body `{ email }`.
- [ ] **Client Validation:** `email` required after trim, valid email format, max 254 chars.
- [ ] **States & Anti-Enumeration Rule (§1.7):**
  - Submitting disables button with loading label.
  - On `200`, replaces the form with a neutral confirmation status box (`role="status"`) stating that if an account exists, a 30-minute reset link was sent (identical whether or not the email exists), plus a "Back to log in" link (`/login`).
  - On error (e.g. `429 RATE_LIMITED` or validation/network error), shows translated `role="alert"` message.

#### B.4 `/reset-password` — Complete Password Reset
- [ ] **Route, Layout & Allowed Roles:** Path `/reset-password` reading `?token=...` from query string, wrapped in `PublicLayout`, public.
- [ ] **API Endpoints:** `POST /api/v1/auth/reset-password` with body `{ token, newPassword }` (`confirmPassword` is never sent).
- [ ] **Missing or Invalid Token State:**
  - If `?token` is missing/empty in URL, immediately shows an alert explaining the link is incomplete with a CTA button to `/forgot-password` (without rendering the password form).
  - If server returns `400 INVALID_RESET_TOKEN`, switches to the invalid/expired link view with a CTA button to `/forgot-password`.
- [ ] **Client Validation:** `newPassword` checked for 8–128 chars + letter + digit; `confirmPassword` must match `newPassword`; both inputs have show/hide toggles.
- [ ] **Success State (§1.8):** User is **not** logged in automatically; displays success banner and a "Log in" CTA button linking to `/login`.

---

### Group C — Citizen Routes (`CitizenLayout`, Role: `CITIZEN`)

#### C.1 `/applications` — Citizen Applications List
- [ ] **Route, Layout & Allowed Roles:** Path `/applications`, wrapped in `CitizenLayout`, guarded for role `CITIZEN`.
- [ ] **API Endpoints:**
  - `GET /api/v1/applications` with query params `{ page, pageSize: 20, status, serviceId, sort }`.
  - `GET /api/v1/services` to populate the service filter dropdown.
- [ ] **Filters, Sorting & Pagination:**
  - Multi-select checkboxes for all 8 `ApplicationStatus` values (`DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`), serialized comma-separated.
  - Service dropdown (`All` + published services) and sort dropdown (`-createdAt` default, `createdAt`, `-updatedAt`, `updatedAt`), plus a "Reset filters" button when any filter is active (changing filters resets `page` to `1`).
  - `<Pagination />` component driven by `meta` (`{ page, pageSize, total, totalPages }`).
- [ ] **Loading, Error, Empty & Item Routing:**
  - Header includes "New application" CTA (`/services`).
  - Loading `<Spinner />`, `<ErrorState />` with `Retry`, and `<EmptyState />` (distinguishing filtered-empty vs no applications yet, with CTA to `/services`).
  - **Draft vs non-draft card routing:** Clicking an application with `status === "DRAFT"` navigates to `/apply/${application.service.id}` (with "Continue application" prompt); every other status navigates to `/applications/${application.id}`.
  - Each card displays localized service name, `applicationNumber` (`dir="ltr"`), `StatusBadge`, `submittedAt`, `dueAt` + red `Overdue` badge when `isOverdue === true`, and `payment.status` badge.

#### C.2 `/applications/:applicationId` — Citizen Application Detail
- [ ] **Route, Layout & Allowed Roles:** Path `/applications/:applicationId`, wrapped in `CitizenLayout`, guarded for role `CITIZEN`.
- [ ] **API Endpoints:**
  - `GET /api/v1/applications/:applicationId` — auto-refetches every **30 seconds** (`30_000 ms`) while status is in `["SUBMITTED", "UNDER_REVIEW", "APPROVED", "OUT_FOR_DELIVERY"]`.
  - `GET /api/v1/services/:serviceId` (when `status !== "DRAFT"`) to map `application.data` keys to localized field/option labels (gracefully falling back to raw keys/values if unavailable).
  - `POST /api/v1/applications/:applicationId/cancel` with `{ reason }` (or `{}` when reason is blank).
  - `GET /api/v1/applications/:applicationId/attachments/:attachmentId/file` (`responseType: "blob"`).
- [ ] **Loading, Error & Not-Found States:**
  - Loading: `<Spinner />`.
  - `404 APPLICATION_NOT_FOUND`: friendly `<EmptyState />` with back button to `/applications`.
  - Other errors: `<ErrorState />` with `Retry`.
- [ ] **Status-Driven Sections & Special Features:**
  - Header with localized service name, `applicationNumber` (`dir="ltr"`), `StatusBadge`, `submittedAt`, `dueAt`, overdue notice when `isOverdue === true`, "Continue application" CTA (`/apply/:serviceId`) if `DRAFT`, and "Cancel application" button **only** while `status === "SUBMITTED"`.
  - **Cancel modal (`SUBMITTED` only):** Optional `reason` textarea validated client-side (`<= 300` chars); on `200`, shows toast and refreshes application; on `409 INVALID_STATUS_TRANSITION`, closes modal, shows "too late / review started" toast, and refetches latest application state.
  - **Status timeline (`status !== "DRAFT"`):** Renders `SUBMITTED -> UNDER_REVIEW -> APPROVED -> OUT_FOR_DELIVERY -> DELIVERED` (plus terminal `REJECTED` / `CANCELLED` step when applicable) with timestamps from `statusHistory`.
  - **Decision cards:**
    - `REJECTED`: alert card showing translated `decision.reasonCode`, citizen-visible `decision.reason`, and "Apply again" CTA (`/apply/:serviceId`).
    - `APPROVED` with `credential`: shows `credential.number` (`dir="ltr"`), credential `StatusBadge`, and link to `/credentials`.
  - **Citizen Delivery Tracking & 6-Digit Delivery Code (`DeliveryCard`):**
    - Shows delivery `StatusBadge`, failed `attempts` count (when `> 0`), and `lastFailure` (`reasonCode` + `reason`).
    - **Strictly while `delivery.status === "OUT_FOR_DELIVERY"`:** displays the large monospace **6-digit `deliveryCode`** (`dir="ltr"`, spaced `aria-label` for screen readers, plus handover warning) and the assigned agent's `fullName` + clickable `tel:` `phone` link.
  - **Submitted answers, address, payment & authenticated attachment open:**
    - Renders `AnswersTable` (`CHECKBOX` -> Yes/No, `DATE` -> formatted date, `SELECT` -> localized option label), `deliveryAddress`, `payment` (`amount`, `status`, `reference`, `paidAt`), and `attachments` list where clicking "Open" downloads the blob with credentials (`GET .../file`), opens `URL.createObjectURL(blob)` in a new tab (`noopener`), and revokes the object URL after 60s.

#### C.3 `/apply/:serviceId` — Citizen 4-Step Application Wizard
- [ ] **Route, Layout & Allowed Roles:** Path `/apply/:serviceId`, wrapped in `CitizenLayout`, guarded for role `CITIZEN`.
- [ ] **Bootstrap & One-Active-Application Draft-Resume Handoff (§4, §4.1):**
  - Calls `GET /api/v1/services/:serviceId`, then `GET /api/v1/applications?serviceId=<serviceId>&status=DRAFT,SUBMITTED,UNDER_REVIEW,APPROVED,OUT_FOR_DELIVERY`:
    - If an existing `DRAFT` is found, calls `GET /api/v1/applications/:id` and resumes editing it with saved `data`, `attachments`, `deliveryAddress`, and `payment`.
    - If an active non-draft application (`SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `OUT_FOR_DELIVERY`) exists, immediately redirects (`replace: true`) to `/applications/:id`.
    - Otherwise calls `POST /api/v1/applications` with `{ serviceId }` to create a new draft (handling race `409 ACTIVE_APPLICATION_EXISTS` by re-running active lookup).
  - Handles `404 SERVICE_NOT_FOUND` and `409 SERVICE_NOT_AVAILABLE` with dedicated `<EmptyState />` screens linking back to `/services`, and generic errors with `<ErrorState onRetry={bootstrap} />`.
- [ ] **Wizard Navigation & Step Sync:**
  - 4 steps (`1: Details`, `2: Documents`, `3: Delivery address`, `4: Review & submit`), synced with URL hash `#step-1`..`#step-4` (optional/preserved) and clickable stepper + `Previous` / `Next` buttons.
  - Leaving Step 1 or Step 3 validates and saves changed fields via `PATCH /api/v1/applications/:id` before switching steps (enforcing `required` fields when jumping directly to Step 4, while allowing partial valid drafts when moving between Steps 1–3).
  - Any `409 APPLICATION_NOT_EDITABLE` response across any step shows an error toast and redirects (`replace: true`) to `/applications/:id`; any `409 SERVICE_NOT_AVAILABLE` switches to the service-unavailable screen.
- [ ] **Step 1 — Dynamic Service Form (`PATCH /api/v1/applications/:id` with `{ data }`):**
  - Renders `service.formSchema.fields` dynamically for all 6 types: `TEXT`, `TEXTAREA`, `NUMBER`, `DATE`, `SELECT` (localized options), `CHECKBOX`, with localized `label`, `helpText`, and required `*`.
  - Validates per-field constraints (`minLength`, `maxLength`, `pattern` regex on `TEXT`, `min`/`max` on `NUMBER`, `minDate`/`maxDate` on `DATE`, allowed option values on `SELECT`, `true` when `required` on `CHECKBOX`).
  - Converts empty/cleared non-checkbox inputs to `null` (merge semantics §4.4) and sends **only changed keys** in `{ data: changedData }`.
  - Supports manual "Save draft" button (with toast) and debounced autosave (`1500 ms` after typing stops) with live status indicator (`Unsaved changes` / `Saving...` / `Saved`) without overwriting concurrent attachment updates or in-flight user typing.
- [ ] **Step 2 — Required Documents Upload (`POST` / `DELETE` Attachments):**
  - Lists `service.requiredDocuments` (or empty message when `[]`) with localized label, `Required` / `Optional` badge, allowed MIME types (`JPG`, `PNG`, `PDF`), and max size in MB.
  - **Client pre-upload validation:** Checks `file.type` against `allowedMimeTypes` and `file.size <= maxSizeBytes` before uploading, showing per-row error message on failure.
  - **Multipart upload with live progress:** Calls `POST /api/v1/applications/:id/attachments` (`FormData` with `requirementKey` + `file`) displaying a live progress bar (`0%–100%`); uploading to an already-uploaded `requirementKey` replaces the previous attachment in UI state.
  - **Delete attachment:** Calls `DELETE /api/v1/applications/:id/attachments/:attachmentId` and removes it from state.
  - **Server upload errors:** Translates and displays `400 FILE_REQUIRED`, `400 UNKNOWN_REQUIREMENT_KEY`, `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_FILE_TYPE`, `415 FILE_CONTENT_MISMATCH`, `409 SERVICE_NOT_AVAILABLE`, and `409 APPLICATION_NOT_EDITABLE`.
- [ ] **Step 3 — Delivery Address (`PATCH /api/v1/applications/:id` with `{ deliveryAddress }`):**
  - Loads governorates from `GET /api/v1/reference/governorates` (with loading spinner and error retry).
  - Pre-fills `phone` from `savedAddress?.phone || user?.phone || ""`.
  - Validates `governorate` (required valid code), `city` (2–60 chars), `addressLine` (5–200 chars), `phone` (Egyptian mobile regex, normalized to `01XXXXXXXXX`), and optional `notes` (0–300 chars, sent as `null` when cleared).
  - Sends only changed subfields in `{ deliveryAddress: changed }` via manual "Save address" button or on step change, mapping `deliveryAddress.*` server errors to fields.
- [ ] **Step 4 — Review, Mock Payment, Discard Draft & Final Submit:**
  - Displays read-only summary cards for Details, Documents (highlighting missing required documents), and Delivery Address (with localized governorate name from `GET /reference/governorates`), each with an "Edit" button jumping back to Step 1, 2, or 3.
  - **Fee & Mock Payment (`POST /api/v1/applications/:id/payment/mock`):**
    - Shows "No fee" when `payment.status === "NOT_REQUIRED"`, or formatted fee + `StatusBadge` (`UNPAID` / `PAID`).
    - When `UNPAID`, shows "Pay (demo)" button calling `POST /applications/:id/payment/mock`; on `200`, updates `application.payment` (`PAID`, `reference`, `paidAt`) and shows toast; on `404 PAYMENT_NOT_ENABLED`, displays inline message that online payment is not enabled in this environment.
  - **Discard Draft (`DELETE /api/v1/applications/:id`):** Opens danger `ConfirmDialog`; on confirm, deletes draft, shows toast, and navigates (`replace: true`) to `/services`.
  - **Submit (`POST /api/v1/applications/:id/submit`) & Error Routing (§4.7):**
    - On `200`, shows success toast and navigates (`replace: true`) to `/applications/${submittedApp.id}`.
    - On `400 MISSING_REQUIRED_DOCUMENTS`: extracts missing `attachments.<key>` from `error.details`, highlights those document rows in red, and jumps to **Step 2**.
    - On `400 MISSING_REQUIRED_FIELDS` or `400 VALIDATION_ERROR`: preserves `error.details` field errors and jumps to **Step 3** if the first failing field starts with `deliveryAddress.`, or **Step 1** otherwise, displaying inline field errors on the mounted form.
    - On `409 PAYMENT_NOT_COMPLETED`: focuses and smooth-scrolls the Fee & Payment box into view.

#### C.4 `/credentials` — Citizen Digital Credentials
- [ ] **Route, Layout & Allowed Roles:** Path `/credentials`, wrapped in `CitizenLayout`, guarded for role `CITIZEN`.
- [ ] **API Endpoints:** `GET /api/v1/credentials`.
- [ ] **Loading, Error & Empty States:** `<Spinner />` while loading, `<ErrorState />` with `Retry` on failure, and `<EmptyState />` with CTA button to `/applications` when `credentials.length === 0`.
- [ ] **Credential Card & QR Code Rendering (`CredentialCard`):**
  - Renders `<QRCodeSVG />` (`qrcode.react`) encoding `${window.location.origin}/verify/${credential.qrToken}` inside a forced white container (`bg-white p-3`, `bgColor="#ffffff"`, `fgColor="#000000"`, `level="M"`) so scanners can read it reliably in both light and dark modes.
  - Shows localized `service.name`, `StatusBadge` (`ACTIVE` / `REVOKED` / `EXPIRED`), warning note + dimmed styling when `status !== "ACTIVE"`, `credential.number` (`dir="ltr"`), `holderName`, `issuedAt`, `expiresAt` (or "No expiry" when `null`), and a "Copy verification link" button (`navigator.clipboard.writeText(verifyUrl)` with success/error toast).

---

### Group D — Admin Routes (`AdminLayout`, Role: `ADMIN`)

#### D.1 `/admin` — Admin Overview Dashboard
- [ ] **Route, Layout & Allowed Roles:** Path `/admin`, wrapped in `AdminLayout`, guarded for role `ADMIN`.
- [ ] **API Endpoints:** `GET /api/v1/admin/stats` (auto-refetches every **60 seconds** / `60_000 ms`).
- [ ] **Loading & Error States:** `<Spinner />` while loading; `<ErrorState />` with `Retry` on failure.
- [ ] **Stats Cards, Deep-Links & Charts:**
  - Clickable `StatCard` links for all 7 non-draft application statuses (`SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`) navigating to `/admin/applications?status=<STATUS>`.
  - Warning-highlighted `StatCard` for `overdueApplications` (`warn` when `> 0`) linking to `/admin/applications?overdue=true`.
  - Warning-highlighted `StatCard` for `unassignedDeliveries` (`warn` when `> 0`) linking to `/admin/deliveries?unassigned=true`.
  - Horizontal CSS bar chart (`BarList`) for `deliveriesByStatus` (`PENDING_ASSIGNMENT`, `ASSIGNED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `FAILED_ATTEMPT`) always showing numeric counts alongside bars.
  - 30-day decision speed card showing `averageDecisionHours30d.toFixed(1)` hours, or localized "Not enough data" when `null`.

#### D.2 `/admin/settings` — System Settings & Announcement Editor
- [ ] **Route, Layout & Allowed Roles:** Path `/admin/settings`, wrapped in `AdminLayout`, guarded for role `ADMIN`.
- [ ] **API Endpoints:**
  - `GET /api/v1/settings` to load current singleton settings.
  - `PATCH /api/v1/admin/settings` sending **only changed fields** among `{ supportEmail, supportPhone, announcement }`.
- [ ] **Client Validation & Payload Rules (§10.8):**
  - `supportEmail`: optional valid email (`<= 254` chars); empty string is sent as `null` to clear.
  - `supportPhone`: optional Egyptian mobile (`phoneRegex`), normalized to `01XXXXXXXXX`; empty string is sent as `null` to clear.
  - `announcement`: "No announcement" checkbox sends `announcement: null`; when unchecked, **both** `announcement.ar` and `announcement.en` are required (1–300 chars each after trim).
  - Submitting with zero changes shows an info toast (`settings.noChanges`) instead of sending an empty `PATCH` (`400 VALIDATION_ERROR`).
- [ ] **Live Preview, Error Mapping & Cache Refresh:**
  - Shows `updatedAt` timestamp and a live preview of the announcement banner in the current UI language.
  - Maps `announcement.ar` and `announcement.en` server validation details to their respective inputs.
  - On `200`, shows success toast and refreshes cached `settings` so `PublicLayout`'s banner/footer reflect changes immediately.

#### D.3 `/admin/applications` — Admin Review Queue & CSV Export
- [ ] **Route, Layout & Allowed Roles:** Path `/admin/applications`, wrapped in `AdminLayout`, guarded for role `ADMIN`.
- [ ] **API Endpoints:**
  - `GET /api/v1/admin/applications` with `{ page, pageSize: 20, status, serviceId, governorate, overdue, q, submittedFrom, submittedTo, sort }`.
  - `GET /api/v1/admin/applications/export` (`responseType: "blob"`) with the **exact same active filter/sort params** except `page` and `pageSize`.
  - `GET /api/v1/admin/services` and `GET /api/v1/reference/governorates` for filter dropdowns.
- [ ] **Filters, Deep-Link Initialization & Client Validation:**
  - Initializes `status` and `overdue` filters if navigated via query string from Dashboard cards (`/admin/applications?status=...` or `?overdue=true`).
  - Status multi-select checkboxes for all 7 non-draft statuses (`DRAFT` is never offered).
  - Search input `q` validated on submit: when non-empty, must be **3–100 chars** (matching `applicationNumber` prefix, exact 14-digit national ID, or citizen name).
  - Service dropdown, governorate dropdown, `submittedFrom` / `submittedTo` date inputs (converted to start-of-day / end-of-day ISO 8601; blocks query and shows `rangeInvalid` error if `from > to`), `overdue` checkbox, sort dropdown (`-submittedAt` default, `submittedAt`, `dueAt`, `-dueAt`), and "Reset filters" button.
- [ ] **CSV Export Behaviour (§7.2):**
  - Clicking "Export CSV" downloads the blob and triggers a browser file download using the server's `Content-Disposition` filename (`applications-YYYYMMDD.csv`).
  - Handles `400 EXPORT_TOO_LARGE` (> 10,000 rows) and `429 RATE_LIMITED` with translated error toasts.
- [ ] **Table, Pagination & States:**
  - Loading `<Spinner />`, `<ErrorState />` with `Retry`, and `<EmptyState />` (filtered vs unfiltered).
  - Table rows (keyboard-accessible button on `applicationNumber` + clickable row) display `applicationNumber` (`dir="ltr"`), localized service name, citizen `fullName` + `nationalIdMasked` (`dir="ltr"`), localized governorate name, application `StatusBadge`, `submittedAt`, `dueAt` + `Overdue` badge when `isOverdue`, `paymentStatus` badge, and `deliveryStatus` badge (or `—`), navigating to `/admin/applications/:id`, plus `<Pagination />`.

#### D.4 `/admin/applications/:applicationId` — Admin Application Review Detail
- [ ] **Route, Layout & Allowed Roles:** Path `/admin/applications/:applicationId`, wrapped in `AdminLayout`, guarded for role `ADMIN`.
- [ ] **API Endpoints:**
  - `GET /api/v1/admin/applications/:applicationId`.
  - `GET /api/v1/admin/services/:serviceId/versions/:serviceVersion` to display answer labels from the **exact frozen service version** the application was submitted under (falling back to raw keys if fetch fails).
  - `POST /api/v1/admin/applications/:applicationId/start-review` (body `{}`).
  - `POST /api/v1/admin/applications/:applicationId/approve` with `{ note }` (when non-empty) or `{}`.
  - `POST /api/v1/admin/applications/:applicationId/reject` with `{ reasonCode, reason }`.
  - `POST /api/v1/admin/credentials/:credentialId/revoke` with `{ reason }`.
  - `GET /api/v1/applications/:applicationId/attachments/:attachmentId/file` (`responseType: "blob"`).
- [ ] **Status-Gated Decision Actions & Modals:**
  - Only one action mutation can run at a time (`busy` disables all action buttons).
  - When `status === "SUBMITTED"`: shows **Start review** button (`SUBMITTED -> UNDER_REVIEW`).
  - When `status === "UNDER_REVIEW"`: shows **Approve** and **Reject** buttons:
    - `ApproveModal`: optional internal `note` validated `<= 500` chars.
    - `RejectModal`: required `reasonCode` (`INCOMPLETE_DOCUMENTS`, `UNCLEAR_DOCUMENTS`, `INVALID_DATA`, `DUPLICATE_REQUEST`, `OTHER`) + required citizen-visible `reason` validated **10–500 chars**, with warning that the citizen will read it.
  - When `credential?.status === "ACTIVE"`: shows **Revoke credential** button opening `RevokeModal` with required internal `reason` validated **10–500 chars**.
  - **Concurrent admin conflict handling:** On `409 INVALID_STATUS_TRANSITION` (or `409 CREDENTIAL_NOT_ACTIVE`), closes modal, shows "changed meanwhile" toast, and refetches `GET /admin/applications/:id`.
- [ ] **Authenticated Attachment Preview & Confidential Sections:**
  - Clicking "Preview" on an attachment fetches the file blob with credentials: `image/*` blobs open inside an in-page `<Modal>` (`URL.createObjectURL` revoked when modal closes/unmounts); `application/pdf` opens in a new browser tab (`noopener`, object URL revoked after 60s).
  - Displays confidential citizen identity card (full unmasked `nationalId`, `fullName`, `birthDate`, `gender`, `email`, `phone`), submitted answers, delivery address, payment details, full `statusHistory` with actor `{ fullName, role }` (or "System") + internal notes, `decision` details (`decidedBy`), `credential` summary (**never** exposing raw `qrToken` text, and `AdminApplication` never exposes citizen `deliveryCode`), and `deliveryRecord` summary with link to `/admin/deliveries`.
  - `404 APPLICATION_NOT_FOUND` (including drafts) renders friendly `<EmptyState />` with link back to `/admin/applications`.

#### D.5 `/admin/services` — Admin Services Management List
- [ ] **Route, Layout & Allowed Roles:** Path `/admin/services`, wrapped in `AdminLayout`, guarded for role `ADMIN`.
- [ ] **API Endpoints:**
  - `GET /api/v1/admin/services` (all services: `DRAFT`, `PUBLISHED`, `UNPUBLISHED`).
  - Row actions (each behind `ConfirmDialog`):
    - `POST /api/v1/admin/services/:id/publish`
    - `POST /api/v1/admin/services/:id/unpublish`
    - `DELETE /api/v1/admin/services/:id`
- [ ] **Table & Action Button Guard Rules (§8):**
  - Header "New service" CTA links to `/admin/services/new`.
  - Loading `<Spinner />`, `<ErrorState />` with `Retry`, and `<EmptyState />` with CTA to `/admin/services/new`.
  - Table shows slug `id` (`dir="ltr"`), localized `draft.name`, localized category, `AvailabilityBadge` (`DRAFT` / `PUBLISHED` / `UNPUBLISHED`), `publishedVersion` (`vN` or `—`), `hasUnpublishedChanges` indicator (icon + text, never colour alone), `updatedAt`, and actions:
    - **Edit** -> `/admin/services/:id`
    - **Publish** -> enabled on row, confirms and calls `POST .../publish` (handling `409 NO_CHANGES_TO_PUBLISH` with translated error toast + list refresh)
    - **Unpublish** -> enabled **only** when `availability === "PUBLISHED"` (handles `409 SERVICE_NOT_PUBLISHED`)
    - **Delete** -> enabled **only** when `availability === "DRAFT"` (never-published; handles `409 SERVICE_CANNOT_BE_DELETED`).

#### D.6 `/admin/services/new` — Create New Service Draft
- [ ] **Route, Layout & Allowed Roles:** Path `/admin/services/new`, wrapped in `AdminLayout`, guarded for role `ADMIN`.
- [ ] **API Endpoints:** `POST /api/v1/admin/services` with full `ServiceDefinition` + `id` slug.
- [ ] **Client Validation & Builder Capabilities (§8.4):**
  - `id` (slug): editable in create mode only, required, 3–60 chars, regex `^[a-z0-9]+(-[a-z0-9]+)*$`.
  - `name` (`{ ar, en }`): both languages required, 1–100 chars each (`dir="rtl"` for `ar`, `dir="ltr"` for `en`).
  - `description` (`{ ar, en }`): both languages required, 1–500 chars each.
  - `category`: `IDENTITY` | `LICENSE` | `CIVIL_RECORD` | `OTHER`.
  - `fee`: input in EGP (`0` to `100,000`, up to 2 decimals) converted to integer piastres `{ amount: Math.round(feeEgp * 100), currency: "EGP" }` (`0–10,000,000`).
  - `slaDays`: integer `1–90`.
  - `validityYears`: "Never expires" checkbox sends `null`; otherwise integer `1–30`.
  - **Required Documents builder (`0–10` items):** Add/remove documents; unique `key` (`^[a-z][a-zA-Z0-9]{0,39}$`), localized `label` (1–200 chars), non-empty subset of `["image/jpeg", "image/png", "application/pdf"]`, `maxSizeMb` converted to `maxSizeBytes` (`1–10,485,760`), and `required` boolean.
  - **Form Fields builder (`0–30` fields):** Add, remove, and **reorder (move up / move down)** fields; unique `key` (`^[a-z][a-zA-Z0-9]{0,39}$`), `type` (`TEXT`, `TEXTAREA`, `NUMBER`, `DATE`, `SELECT`, `CHECKBOX`), localized `label` (1–200 chars), optional localized `helpText` (**both** languages 1–200 chars or **both** empty -> `null`), `required` boolean, `SELECT` options editor (`2–50` options with unique non-empty `value` + localized `label`), and type-specific validation inputs (`minLength`/`maxLength` `0–2000` with `min <= max`, `pattern` valid regex `<= 200` chars on `TEXT`, `min`/`max` numbers on `NUMBER`, `minDate`/`maxDate` `YYYY-MM-DD` on `DATE`), clearing inapplicable validation keys when `type` changes.
  - Live Citizen Form **Preview** toggle rendering the current draft fields.
- [ ] **Server Error Mapping & Success Navigation:**
  - Maps `409 SERVICE_ALREADY_EXISTS` and `400 INVALID_FORM_SCHEMA` (`error.details[]` paths like `formSchema.fields[2].options` / `requiredDocuments[0].key`) to summary alert list + highlighted row borders + inline field errors.
  - On `201`, shows toast and navigates to `/admin/services/${saved.id}`.

#### D.7 `/admin/services/:serviceId` — Edit Service Draft, Publish & Version History
- [ ] **Route, Layout & Allowed Roles:** Path `/admin/services/:serviceId`, wrapped in `AdminLayout`, guarded for role `ADMIN`.
- [ ] **API Endpoints:**
  - `GET /api/v1/admin/services/:serviceId` (`refetchOnWindowFocus: false` so background focus never wipes unsaved edits).
  - `PATCH /api/v1/admin/services/:serviceId` sending **only changed top-level keys** (arrays/objects replaced wholesale per §8.5; `id` is read-only and never sent in `PATCH`).
  - `POST /api/v1/admin/services/:serviceId/publish`, `POST /api/v1/admin/services/:serviceId/unpublish` (via `ConfirmDialog`).
  - `GET /api/v1/admin/services/:serviceId/versions/:version` (inside `VersionsDrawer`).
- [ ] **Dirty State, Unsaved-Changes Guard & Publish Gating:**
  - Registers `window` `beforeunload` prompt whenever the form has unsaved changes.
  - Save button is disabled when there are no changes.
  - **Publish button is disabled while unsaved form changes exist** (prompting the admin to save the draft first before publishing).
  - Sticky bottom bar shows `AvailabilityBadge`, `publishedVersion`, `hasUnpublishedChanges` warning, `Preview` toggle, `Versions` drawer button (when `publishedVersion >= 1`), `Unpublish` (enabled only when `PUBLISHED`), `Publish`, and `Save`.
- [ ] **Frozen Versions Drawer (`VersionsDrawer`):**
  - Lists versions `v1..v<publishedVersion>` (newest first, marking live version), traps focus and closes on `Escape`, and fetches `GET /admin/services/:id/versions/:version` on selection to render read-only `DefinitionView`.
- [ ] **Loading & Error States:** `<Spinner />` while loading; `<ErrorState />` (without retry on `404 SERVICE_NOT_FOUND`) + back link to `/admin/services`.

#### D.8 `/admin/deliveries` — Admin Deliveries Queue, Detail Drawer & Agent Assignment
- [ ] **Route, Layout & Allowed Roles:** Path `/admin/deliveries`, wrapped in `AdminLayout`, guarded for role `ADMIN`.
- [ ] **API Endpoints:**
  - `GET /api/v1/admin/deliveries` with `{ page, pageSize: 20, sort, status, governorate, agentId, unassigned }`.
  - `GET /api/v1/admin/deliveries/:id` (inside slide-over `DeliveryPanel`).
  - `POST /api/v1/admin/deliveries/:id/assign` with `{ agentId }` (inside `AssignModal`).
  - `GET /api/v1/admin/staff?role=AGENT&isActive=true&pageSize=100` (active agents dropdown) and `GET /api/v1/reference/governorates`.
- [ ] **Filters & Deep-Links:**
  - Supports initialization from `/admin/deliveries?unassigned=true` (Dashboard card deep-link).
  - Multi-select checkboxes for all 5 `DeliveryStatus` values (`PENDING_ASSIGNMENT`, `ASSIGNED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `FAILED_ATTEMPT`), governorate filter, agent filter, sort (`-createdAt` default, `createdAt`), `unassigned` checkbox, "Clear filters" button, and `<Pagination />`.
- [ ] **Side Panel & Agent Assignment Rules (§9.3):**
  - Clicking a row opens `DeliveryPanel` fetching `GET /admin/deliveries/:id` (recipient name, phone `dir="ltr"`, governorate + city, addressLine, notes, assigned agent, `assignedAt`, `attempts`, `lastFailure`).
  - **Assign / Reassign button is shown ONLY when `status` is in `["PENDING_ASSIGNMENT", "ASSIGNED", "FAILED_ATTEMPT"]`** (hidden for `OUT_FOR_DELIVERY` and `DELIVERED`).
  - `AssignModal` lets admin pick an active `AGENT` and submits `POST .../assign`; handles `404 AGENT_NOT_FOUND`, `404 DELIVERY_NOT_FOUND`, and `409 INVALID_STATUS_TRANSITION` (refreshing deliveries list on state conflict).

#### D.9 `/admin/staff` — Admin Staff Accounts (`ADMIN` & `AGENT`)
- [ ] **Route, Layout & Allowed Roles:** Path `/admin/staff`, wrapped in `AdminLayout`, guarded for role `ADMIN`.
- [ ] **API Endpoints:**
  - `GET /api/v1/admin/staff` with `{ page, pageSize: 20, role, isActive, q, sort }`.
  - `POST /api/v1/admin/staff` with `{ fullName, email, phone, role, governorate?, temporaryPassword }`.
  - `PATCH /api/v1/admin/staff/:id` with **only changed fields** among `{ fullName, phone, governorate?, isActive }`.
  - `GET /api/v1/reference/governorates`.
- [ ] **List Filters & Search Validation (§10.2):**
  - Search `q` validated on submit: when non-empty, **2–100 chars** (name or email).
  - Role filter (`All`, `ADMIN`, `AGENT`), active status filter (`All`, `true`, `false`), sort (`-createdAt` default, `createdAt`, `fullName`, `-fullName`), reset button, and `<Pagination />`.
- [ ] **Create & Edit Staff Modal (`StaffFormModal`, §10.1 & §10.3):**
  - **Create mode:** Validates `fullName` (§0.12), `email`, `phone` (normalized `01XXXXXXXXX`), `role` (`ADMIN` or `AGENT`), `governorate` (**required** when `role === "AGENT"`, **omitted/forbidden** when `role === "ADMIN"`), and `temporaryPassword` (8–128 chars with letter + digit), including a cryptographic **"Generate"** button (`crypto.getRandomValues`) with one-time copy hint.
  - **Edit mode:** `email` is read-only and `role` is disabled (immutable); sends only changed fields (`NO_CHANGES` shows info toast); toggling `isActive` from `true` to `false` requires a two-step confirmation warning inside the modal before submitting.
  - **Server Error Handling:** Maps `409 EMAIL_ALREADY_REGISTERED` to the `email` field, and surfaces translated messages for `409 CANNOT_MODIFY_SELF`, `409 LAST_ADMIN`, `409 AGENT_HAS_ACTIVE_DELIVERIES`, `400 GOVERNORATE_NOT_ALLOWED`, and `404 USER_NOT_FOUND`.

#### D.10 `/admin/citizens` — Admin Citizens Directory & Activation Toggle
- [ ] **Route, Layout & Allowed Roles:** Path `/admin/citizens`, wrapped in `AdminLayout`, guarded for role `ADMIN`.
- [ ] **API Endpoints:**
  - `GET /api/v1/admin/citizens` with `{ page, pageSize: 20, q, isActive }`.
  - `PATCH /api/v1/admin/citizens/:id` with `{ isActive: boolean }`.
- [ ] **Search Validation, Table & Confirm Toggle (§10.4, §10.5):**
  - Search `q` validated on submit: when non-empty, **3–100 chars** (name, email, or exact 14-digit national ID); plus `isActive` filter (`All`, `true`, `false`), reset button, and `<Pagination />`.
  - Table shows `fullName`, `nationalIdMasked` (`dir="ltr"`), `email` (`dir="ltr"`), `phone` (`dir="ltr"`), `createdAt`, and an accessible `role="switch"` (`aria-checked`) status button.
  - Clicking a citizen's switch opens `ConfirmDialog` explaining session invalidation on deactivate (or re-enabling login on activate); confirming calls `PATCH /admin/citizens/:id`, shows toast, and refreshes list (handling `404 USER_NOT_FOUND`).

#### D.11 `/admin/audit-logs` — Append-Only System Audit Logs
- [ ] **Route, Layout & Allowed Roles:** Path `/admin/audit-logs`, wrapped in `AdminLayout`, guarded for role `ADMIN`.
- [ ] **API Endpoints:** `GET /api/v1/admin/audit-logs` with `{ page, pageSize: 20, action, entityType, entityId, actorId, from, to }` (read-only; no create/edit/delete endpoints exist).
- [ ] **Filters & Date-Range Validation (§10.6):**
  - Collapsible multi-select checkbox group for all 24 `AuditAction` values (comma-separated).
  - `entityType` dropdown (`APPLICATION`, `SERVICE`, `CREDENTIAL`, `DELIVERY`, `USER`, `SETTINGS`), `entityId` input (`dir="ltr"`), `actorId` input (`dir="ltr"`), and `from` / `to` date inputs (ISO 8601 start/end of day; blocks query and shows `rangeInvalid` alert when `from > to`), plus reset button and `<Pagination />`.
- [ ] **Table & Expandable Metadata Row:**
  - Displays `createdAt`, `actor` (`fullName (role)` or localized `"System"` when `null`), localized `action` (tolerating unknown future actions by showing raw string), `entityType`, `entityId` (`dir="ltr"`), and an expand/collapse "Details" button (`aria-expanded`, disabled when `metadata` is empty `{}`) revealing key/value pairs from `log.metadata`.

---

### Group E — Agent Routes (`AgentLayout`, Role: `AGENT`)

#### E.1 `/agent/deliveries` — Agent Assigned Deliveries List
- [ ] **Route, Layout & Allowed Roles:** Path `/agent/deliveries`, wrapped in `AgentLayout`, guarded for role `AGENT`.
- [ ] **API Endpoints:**
  - `GET /api/v1/agent/deliveries` with `{ status, page, pageSize: 20, sort: "assignedAt" }` (oldest assignment first per §9.4).
  - `GET /api/v1/reference/governorates` for localized governorate names.
- [ ] **Mobile-Friendly Status Tabs & States:**
  - 3 large touch-target (`min-h-[48px]`) `role="tab"` buttons:
    - `Active` (default): `status=ASSIGNED,OUT_FOR_DELIVERY`
    - `Failed attempts`: `status=FAILED_ATTEMPT`
    - `Delivered`: `status=DELIVERED`
  - Loading `<Spinner />`, `<ErrorState />` with `Retry`, per-tab `<EmptyState />`, delivery cards showing `recipientName`, `applicationNumber` (`dir="ltr"`), localized governorate + city, and `StatusBadge` linking to `/agent/deliveries/:deliveryId`, plus `<Pagination />` when `totalPages > 1`.

#### E.2 `/agent/deliveries/:deliveryId` — Agent Delivery Execution & 6-Digit Code Handover
- [ ] **Route, Layout & Allowed Roles:** Path `/agent/deliveries/:deliveryId`, wrapped in `AgentLayout`, guarded for role `AGENT`.
- [ ] **API Endpoints:**
  - `GET /api/v1/agent/deliveries/:deliveryId` (agent view never contains national ID, attachments, email, or delivery code).
  - `POST /api/v1/agent/deliveries/:deliveryId/start` (body `{}`).
  - `POST /api/v1/agent/deliveries/:deliveryId/deliver` with `{ code }`.
  - `POST /api/v1/agent/deliveries/:deliveryId/fail` with `{ reasonCode, reason? }`.
  - `GET /api/v1/reference/governorates`.
- [ ] **Loading, Error & Not-Found States:**
  - Loading `<Spinner />`; `404 DELIVERY_NOT_FOUND` (unknown or reassigned to another agent) renders a friendly card with back button to `/agent/deliveries`; other errors render `<ErrorState />` with `Retry`.
- [ ] **Recipient Info & Click-to-Call:**
  - Displays `recipientName`, `applicationNumber` (`dir="ltr"`), `StatusBadge`, localized `service.name`, localized governorate + city + `addressLine`, `notes` (or `—`), `attempts`, `lastFailure` details (when present), and a full-width `tel:${address.phone}` call button (`dir="ltr"`).
- [ ] **State-Machine Actions, 6-Digit Code & 5-Attempt Lock (§9.6–§9.8):**
  - **When `status === "ASSIGNED"`:** Renders full-width "Start delivery" button calling `POST .../start` (`ASSIGNED -> OUT_FOR_DELIVERY`), refreshing delivery state and showing toast.
  - **When `status === "OUT_FOR_DELIVERY"`:** Renders both `CodeEntry` and `FailForm`:
    - **`CodeEntry`:** Numeric-only input (`inputMode="numeric"`, `dir="ltr"`, `maxLength={6}`, strips non-digits `\D`), submit enabled only when `code.length === 6 && !locked`.
      - On `200`: transitions to a dedicated green "Delivered" confirmation screen with back link to `/agent/deliveries`.
      - On `400 INVALID_DELIVERY_CODE`: clears the 6-digit input and shows translated wrong-code error.
      - **On `409 DELIVERY_CODE_LOCKED` (5 wrong attempts reached):** sets `locked = true`, disables the code input and confirm button, displays a lock warning alert instructing the agent to report a failed attempt, and visually emphasises `FailForm`'s submit button.
    - **`FailForm`:** Radio group for `reasonCode` (`CITIZEN_UNAVAILABLE`, `WRONG_ADDRESS`, `CITIZEN_REFUSED`, `OTHER`) + `reason` textarea (**required 5–300 chars** when `reasonCode === "OTHER"`, optional `0–300 chars` otherwise; omitted from body when blank). On `200`, shows toast, resets `locked`, and refreshes delivery (`OUT_FOR_DELIVERY -> FAILED_ATTEMPT`).
  - **When `status === "FAILED_ATTEMPT"`:** Shows read-only notice waiting for admin reassignment.
  - **When `status === "DELIVERED"`:** Shows read-only delivered confirmation card.
  - **Concurrent status changes:** Any `409 INVALID_STATUS_TRANSITION` across `start`, `deliver`, or `fail` shows translated toast and refetches delivery state.

---

### Group F — Shared Authenticated Routes (`SharedLayout`, Roles: `CITIZEN`, `ADMIN`, `AGENT`)

#### F.1 `/profile` — Own Account Profile
- [ ] **Route, Layout & Allowed Roles:** Path `/profile`, wrapped in `SharedLayout` (`CitizenLayout` / `AdminLayout` / `AgentLayout` by `user.role`), guarded for any authenticated role (redirected to `/change-password` if `user.mustChangePassword` is true).
- [ ] **API Endpoints:** `PATCH /api/v1/auth/me` sending **only changed fields** among `{ phone, preferredLanguage }`, followed by `GET /api/v1/auth/me` (`refreshUser`).
- [ ] **Read-Only Identity vs Editable Fields (§1.4):**
  - Displays immutable identity fields read-only: `fullName`, `email`, localized `role`; plus `nationalId`, `birthDate`, and localized `gender` for `CITIZEN`; plus `governorate` for `AGENT`.
  - Editable form validates `phone` (Egyptian mobile regex, normalized to `01XXXXXXXXX`) and `preferredLanguage` (`"ar"` | `"en"`).
  - Submitting with no changes shows an info toast (`profile.noChanges`) without calling `PATCH /auth/me`.
  - Changing `preferredLanguage` immediately switches the active UI language (`lang` & `dir` on `<html>` + `localStorage`) upon save.
  - Includes a link to `/change-password`.

#### F.2 `/change-password` — Change Password (Voluntary & Forced First-Login)
- [ ] **Route, Layout & Allowed Roles:** Path `/change-password`, wrapped in `SharedLayout`, accessible to any authenticated role **including** accounts with `mustChangePassword: true`.
- [ ] **API Endpoints:** `POST /api/v1/auth/change-password` with `{ currentPassword, newPassword }` (`confirmPassword` is never sent), followed by `GET /api/v1/auth/me` (`refreshUser`) so `user.mustChangePassword` becomes `false`.
- [ ] **Forced-Change Banner & Client Validation (§1.6):**
  - Displays an inline status notice when `user.mustChangePassword === true`.
  - Validates `currentPassword` (1–128 chars), `newPassword` (8–128 chars, at least one letter and one digit, and **must differ** from `currentPassword`), and `confirmPassword === newPassword`, with show/hide toggles on all 3 password inputs.
- [ ] **Server Error Mapping & Post-Change Redirect:**
  - Maps `401 INVALID_CURRENT_PASSWORD` to `currentPassword` and `400 PASSWORD_UNCHANGED` to `newPassword`.
  - On `200`, refreshes user (`mustChangePassword` cleared), shows success toast, and navigates (`replace: true`) to `getRoleHome(freshUser.role)`.

#### F.3 `/notifications` — Notifications Center
- [ ] **Route, Layout & Allowed Roles:** Path `/notifications`, wrapped in `SharedLayout`, guarded for any authenticated role (`CITIZEN`, `ADMIN`, `AGENT`).
- [ ] **API Endpoints:**
  - `GET /api/v1/notifications` with `{ page, pageSize: 10, isRead }` (`isRead: "false"` when "Unread only" filter is active, omitted when "All" is active).
  - `POST /api/v1/notifications/:id/read` (body `{}`).
  - `POST /api/v1/notifications/read-all` (body `{}`).
- [ ] **Filters, Entity Navigation & States (§0.20, §6):**
  - Filter toggle buttons: `All` vs `Unread only` (resetting `page` to `1`), plus header "Mark all as read" button (`POST /notifications/read-all` -> refreshes list & unread bell count + shows toast).
  - Loading `<Spinner />`, `<ErrorState />` with `Retry`, and `<EmptyState />` (with distinct messages for unread-empty vs all-empty).
  - Each notification row shows unread indicator dot/badge, localized `NotificationType` badge (falling back gracefully on unknown types), `createdAt` (`formatDateTime`), localized `title` and `body`, and an individual "Mark as read" button when `!isRead`.
  - Clicking a notification title marks it read (if unread) and navigates to `/applications/:id` when `entity.type === "APPLICATION"` or `/agent/deliveries/:id` when `entity.type === "DELIVERY"`.
  - Renders `<Pagination />` when `meta.totalPages > 1`.

---

### Group G — Fallback Routes & Error Boundary

#### G.1 `/forbidden` (and Role-Mismatch Guard Fallback) — 403 Access Denied
- [ ] **Route, Layout & Allowed Roles:** Rendered both at explicit path `/forbidden` and inline whenever an authenticated user visits a route restricted to another role; wrapped in `SharedLayout` when authenticated (or `PublicLayout` when anonymous).
- [ ] **Behaviour:** Displays `403`, localized "Access Denied" title & explanation, and a primary CTA button linking to `getRoleHome(user.role)` when authenticated ("Go to my dashboard") or `/` when anonymous ("Go home").

#### G.2 `*` — 404 Page Not Found
- [ ] **Route, Layout & Allowed Roles:** Catch-all path `*`, wrapped in `SharedLayout` when `isAuthenticated` is true or `PublicLayout` when anonymous.
- [ ] **Behaviour:** Displays `404`, localized "Page Not Found" title & explanation, and a primary CTA button linking to `getRoleHome(user.role)` when authenticated or `/` when anonymous.

#### G.3 Root Error Boundary — Uncaught Render Crash Fallback
- [ ] **Scope:** Top-level React error boundary wrapping the entire application tree.
- [ ] **Behaviour:** Catches unexpected render/lifecycle errors, displays a localized `role="alert"` fallback card (`pages.errorBoundaryTitle` / `pages.errorBoundaryMessage`), and provides a "Reload page" button (`window.location.reload()`).
