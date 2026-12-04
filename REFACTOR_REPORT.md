# Fast ID Web — Refactor Report (`REFACTOR_REPORT.md`)

Branch: `refactor/simple-structure` (started from tag `pre-swarm` / `8659942`).

## 1. Before vs. After Metrics

| Metric | Before (`pre-swarm`) | After (`refactor/simple-structure`) | Change |
|---|---:|---:|---|
| Files in `src/` | 188 | **124** | -64 files (-34%) |
| Total lines in `src/` | 17,069 | **11,591** | -5,478 lines (-32%) |
| Total dependencies (runtime + dev) | 26 (12 + 14) | **19 (6 + 13)** | -7 forbidden libraries (59 npm pkgs removed) |
| Code files > 150 lines (excl. flat locales) | 29 | **0** | 100% within budget |
| Largest code file | 665 lines (`mocks/handlers.js`) / 439 lines (`ApplyPage.jsx`) | **150 lines** (`Deliveries.jsx`, `Citizens.jsx`, `ReviewQueue.jsx`) | -77% max file size |
| Custom hooks (besides 3 context hooks) | 8 | **0** | Only `useAuth`, `useLanguage`, `useToast` |
| `import.meta.glob` / dynamic `import()` | 7 | **0** | Zero magic loading |
| Barrel `index.js` files | 2 | **0** | Direct relative imports only |
| `@/` path alias files | 95 | **0** | Removed from `vite.config.js` |
| Forbidden React patterns (`useMemo`, `useCallback`, `forwardRef`, `useReducer`, `lazy`, `Suspense`) | 36+ hits | **0** | Zero hits |
| ESLint errors / warnings | 0 errors / 4 warnings | **0 errors / 0 warnings** | Clean lint |
| `npm run check:i18n` | 1,090 keys / lang | **1,090 keys / lang** | 100% key & `{var}` parity |
| `npm run build` & `npm run build:demo` | Passing | **Passing** | Both production and demo builds green |

## 2. Removed Forbidden Libraries
1. `@tanstack/react-query` → replaced with `useState` + `useEffect` + `async loadX()` functions
2. `react-hook-form` → replaced with controlled inputs
3. `@hookform/resolvers` → replaced with plain `validate*()` functions
4. `zod` → replaced with plain JS validators in `src/utils/validators.js`, `nationalId.js`, `validateStepDetails.js`, `serviceValidation.js`
5. `i18next` → replaced with `src/context/LanguageContext.jsx` + `src/locales/{ar,en}.js`
6. `react-i18next` → replaced with `useLanguage()` (`t`, `localize`, `language`, `isRtl`, `toggleLanguage`)
7. `msw` (+ `public/mockServiceWorker.js`) → replaced with plain `if (useMocks)` switches inside `src/api/*.js` + `src/mock/*`

## 3. Behaviour & Contract Verification
- All 29 application routes (`/`, `/services`, `/services/:serviceId`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify`, `/verify/:qrToken`, `/applications`, `/applications/:applicationId`, `/apply/:serviceId`, `/credentials`, `/admin`, `/admin/applications`, `/admin/applications/:applicationId`, `/admin/services`, `/admin/services/new`, `/admin/services/:serviceId`, `/admin/deliveries`, `/admin/staff`, `/admin/citizens`, `/admin/audit-logs`, `/admin/settings`, `/agent/deliveries`, `/agent/deliveries/:deliveryId`, `/profile`, `/change-password`, `/notifications`, `/forbidden`, `*`) are explicitly wired in `src/App.jsx` and implemented in plain React.
- Cookie-only auth (`withCredentials: true`), zero token storage in `localStorage`, `error.code` translation, RFC 5987 UTF-8 download filenames, blob JSON error parsing, forced-password-change network silence (no `NotificationBell` / SSE / polling while `mustChangePassword` is true), Arabic RTL default + English LTR, and zero-flash dark mode are all preserved.
- **Accepted behavioural simplifications (recorded in `REFACTOR_PLAN.md`):**
  - List filters and page numbers live in `useState` (not synced to URL query params), except the 3 true URL inputs (`/login?from=`, `/reset-password?token=`, `/verify/:qrToken`).
  - Automatic React Query background refetch-on-focus and auto-retry are dropped; pages reload on mount and after mutations (with explicit 30s polling on live application details and 60s refresh on the admin dashboard).
  - Dev-only pages `DevUiPage` and `DevLoginPage` were removed; `src/mock/DevRoleBar.jsx` remains in mock/demo builds.

## 4. Readability Check (3 Largest Pages)
Reviewed the three largest pages against the single test (*can a beginner React student read top to bottom and explain every line?*):
1. `src/pages/admin/ReviewQueue.jsx` (150 lines) — passes: plain `useState` filters, `loadQueue()`, `handleExportClick()`, readable table.
2. `src/pages/admin/Deliveries.jsx` (150 lines) — passes: plain filters, table, `DeliveryPanel` + `AssignModal`.
3. `src/pages/admin/Citizens.jsx` (150 lines) — passes: search form, table with accessible switch, `ConfirmDialog`.

## 5. Remaining Risks / Notes
- `src/pages/admin/AuditLogs.jsx` has one deeply indented table body block (32 spaces due to `<Fragment>` + expandable detail row); still 123 lines total and easy to read.
- `vite build` prints the standard >500 kB chunk advisory because `html5-qrcode` is bundled synchronously (dynamic `import()` / `React.lazy` is intentionally forbidden by the simplicity rules).
- Before merging `refactor/simple-structure` to `main`, teammates should test against the live backend (`VITE_USE_MOCKS=false`) for every role and confirm SSE `/notifications/stream` and multipart attachment uploads end-to-end.
