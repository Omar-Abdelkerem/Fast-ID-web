# Fast ID Web — Refactor Audit (Phase 0)

Measured on branch `refactor/simple-structure` at tag `swarm-snapshot` (code identical to `pre-swarm` / `main` `8659942`).
Re-measured from scratch in session 2; nothing here is copied from the interrupted swarm run.

## 1. Baseline numbers

| Metric | Value |
|---|---|
| Files in `src/` | **188** (103 `.jsx`, 51 `.js`, 30 `.json`, 4 `.css`) |
| Total lines in `src/` | **17,069** (jsx 9,622 · js 4,510 · json 2,476 · css 461) |
| Dependencies | **26** (12 runtime + 14 dev) |
| Forbidden libraries | **7**: `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers`, `zod`, `i18next`, `react-i18next`, `msw` |
| Files over 150 lines (js/jsx) | **29** |
| Largest file | `mocks/handlers.js` 665 lines; largest page `features/apply/pages/ApplyPage.jsx` 439 lines |
| Deepest indentation (JSX nesting proxy) | 34 spaces (~17 levels) in `features/audit-logs/pages/AuditLogsPage.jsx` |
| Custom hooks (besides context hooks) | **8**: `useLocalized`, `useGovernorates`, `useGovernorateName`, `useListParams`, `useServiceAction`, `useErrorText`, `useFeeText`, plus `useToast`/`useAuth` context hooks |
| `import.meta.glob` (magic loading) | **6** files |
| Barrel `index.js` | 2 (`components/index.js`, `layouts/index.js`) + `i18n/index.js` setup module |
| `@/` alias imports | **95** files |
| Files using React Query | 38 · React Hook Form 19 · Zod 12 · MSW 14 · `useTranslation` 74 |
| `useMemo` / `useCallback` | 15 / 16 hits in 7 files |
| `forwardRef` + `useImperativeHandle` | 2 files (apply wizard) |
| Class components | 1 (`RootErrorBoundary`, allowed to stay) + `ApiError extends Error` |
| Baseline health | `npm run lint` 0 errors / 4 warnings · `npm run build` OK (763 kB JS) · `check:i18n` OK (1,090 keys) |

## 2. Forbidden items and where they live

| Item | Where | Replacement |
|---|---|---|
| `@tanstack/react-query` | `main.jsx` (QueryClient), `lib/auth.jsx`, 36 pages/components | `useState` + `useEffect` + a `loadX()` function (recipe 5.2) |
| `react-hook-form` + `@hookform/resolvers` + `zod` | auth pages, apply wizard, staff modal, service editor, settings, fail form | controlled inputs + one `validateX()` per form, helpers in `utils/validators.js` |
| `i18next` + `react-i18next` | `i18n/index.js`, 74 files, 15 namespaces × 2 languages (30 JSON files) | `LanguageContext` + `locales/ar.js`, `locales/en.js` |
| `msw` | `main.jsx` dynamic import, `mocks/*`, 12 `features/*/mocks.js`, `public/mockServiceWorker.js` | `if (useMocks)` switch inside `api/*.js` + plain mock files |
| `import.meta.glob` | `App.jsx` (routes), `layouts/navRegistry.js` (menus), `i18n/index.js` (locales), `mocks/handlers.js`, `layouts/OptionalNotificationBell.jsx`, `layouts/OptionalDevRoleSwitcher.jsx` | explicit imports and plain lists |
| dynamic `import()` | `main.jsx` | none needed |
| `useMemo` / `useCallback` | `ToastProvider`, `lib/auth.jsx`, `App.jsx`, `ApplyPage`, `DynamicForm`, `DeliveryAddressStep`, `ServiceEditorPage`, `useLocalized` | plain variables and functions |
| `forwardRef` / `useImperativeHandle` | `apply/components/DynamicForm.jsx`, `DeliveryAddressStep.jsx` | lift form state to the wizard page |
| barrels / alias | `components/index.js`, `layouts/index.js`, `@/` in 95 files | real relative paths |

## 3. Complexity hotspots

| File | Problem | Why it is hard for a student | How to simplify |
|---|---|---|---|
| `App.jsx` (305) | routes discovered by `import.meta.glob`, `wrapFeatureRoute` switch, conditional dev placeholder routes | you cannot see which pages exist | one explicit `<Routes>` list |
| `lib/api.js` (355) | `ApiError` class, handler registry returning an unsubscribe closure, 6 wrapper functions, envelope validation | many layers before reaching axios | recipe 5.1 interceptor + tiny functions per endpoint; download helper in `utils/download.js` |
| `lib/auth.jsx` (327) | refs mirroring props, `useCallback`/`useMemo`, two guard components, redirect rules, query cache clearing | mixes 4 concerns | `AuthContext.jsx` + `ProtectedRoute.jsx` + `utils/roles.js` |
| `i18n/index.js` + 30 JSON | globbed namespaces, `{{var}}` interpolation, `t("ns:key")` | magic | two flat JS objects, `t(key)` + `.replace` |
| `mocks/handlers.js` (665) + 12 `mocks.js` + `fixtures.js` (349) | MSW service worker, globbed handlers | needs knowledge of service workers | plain mock functions called from `api/*.js` |
| `apply/pages/ApplyPage.jsx` (439) + 4 steps (250–316 each) + `buildFormSchema.js` | `forwardRef` + imperative handles, schema built at runtime with zod, `useCallback` bootstrap | the hardest flow is also the most abstract | `Apply.jsx` owns state; `apply/Step*.jsx` receive props; `validateStepDetails.js` plain loop |
| `admin-services/schema.js` (302) | zod schemas + converters for the editor | schema DSL | `serviceEditor/serviceValidation.js` plain checks |
| `notifications/NotificationBell.jsx` (291) | SSE + polling + dropdown + dedupe in one file, deep JSX (28) | too many jobs | `NotificationBell.jsx` (stream + count) + small dropdown part |
| `layouts/SidebarShell.jsx` (322) + `navRegistry.js` | menu built from globbed `nav` exports, deep JSX | menu items invisible | explicit links in `CitizenLayout` / `AdminLayout` |
| `audit-logs/pages/AuditLogsPage.jsx` | nesting ~17 levels | unreadable JSX | split filters and table row |
| List pages (`ReviewQueue`, `Citizens`, `Staff`, `Deliveries`, `Notifications`, `Applications`, `Catalog`) | filters synced to URL via `useSearchParams` / `useListParams`, `Object.entries(...).forEach` tricks | clever URL code | filters in `useState` (decision in plan) |
| `*/components/darkScope.js` ×3, `Icon.jsx` ×3, `useGovernorates` / `useGovernorateName` | duplicated tiny abstractions per feature | same thing in 3 names | dark rules go to `styles/fid-dark.css`; icons inline `<span className="material-icons">` |
| `components/DevUiPage.jsx` (280), `pages/DevLoginPage.jsx` | dev-only showcase pages | dead weight for students | delete (mock role bar stays) |
| `layouts/Optional*.jsx` | glob trick to import a file only if it exists | magic | direct imports |

## 4. Things that are fine and stay
- Tailwind + `index.css` + `fid-dark.css`, `index.html` pre-paint theme script (KEEP_STYLING).
- `qrcode.react`, `html5-qrcode`, `axios`, `react-router-dom`.
- `RootErrorBoundary` (the one allowed root error screen).
- `scripts/copy-404.mjs` and the demo build mode.
