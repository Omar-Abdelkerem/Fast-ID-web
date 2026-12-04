# Fast ID Web

Frontend web application for the **Fast ID** digital government identity & services graduation project.
Built with **plain, beginner-friendly React 18**, Vite, Tailwind CSS, Axios, and React Router v6.

For a beginner-friendly walkthrough in Egyptian Arabic, read [`CODE_GUIDE.md`](./CODE_GUIDE.md).
For teammates rebasing older branches, read [`MIGRATION_NOTES.md`](./MIGRATION_NOTES.md).

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Production build (`VITE_USE_MOCKS` tree-shaken out) |
| `npm run build:demo` | Static demo build using in-memory mocks (`src/mock/*`) |
| `npm run lint` | Run ESLint across the repo |
| `npm run check:i18n` | Verify 100% key and `{placeholder}` parity between `ar.js` and `en.js` |
| `npm run preview` | Preview production build locally |

## Environment Variables (`.env`)

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend origin (leave empty for same-origin or when using Vite dev proxy) |
| `VITE_USE_MOCKS` | `"true"` to serve local in-memory mock data in dev, `"false"` to call the real API |
| `VITE_DEV_PROXY_TARGET` | Optional Vite dev proxy target for `/api` (e.g. `http://localhost:4000`) |

## Folder Structure

```text
src/
  main.jsx          App entry (3 Contexts + BrowserRouter + RootErrorBoundary)
  App.jsx           All 29 routes in one explicit list
  api/              Thin Axios modules (one file per API group)
  context/          AuthContext, LanguageContext, ToastContext
  components/       Small shared UI components (Spinner, Modal, Pagination, StatusBadge, ...)
  layouts/          PublicLayout, CitizenLayout, AdminLayout, AgentLayout, RoleLayout
  pages/
    public/         Landing, Services, ServiceDetail, Login, Register, Forgot/ResetPassword, Verify, VerifyResult
    citizen/        Applications, ApplicationDetail, Apply (4-step wizard), Credentials
    admin/          Dashboard, ReviewQueue, ReviewDetail, ServicesList, ServiceEditor, Deliveries, Staff, Citizens, AuditLogs, Settings
    agent/          MyDeliveries, DeliveryDetail
    shared/         Profile, ChangePassword, Notifications
  utils/            format, validators, nationalId, roles, download
  locales/          ar.js & en.js (1,090 flat keys each)
  mock/             Plain JS in-memory mock data (used only in dev/demo mock mode)
  styles/           Tailwind CSS + dark mode styles
```
