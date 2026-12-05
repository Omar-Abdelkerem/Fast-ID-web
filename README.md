# Fast ID — Frontend (`Fast-ID-web`)

Web application for the **Fast ID** digital government identity & services graduation project (Citizen, Admin, and Delivery Agent portals + Public Services Catalog & QR Verification).

Built with **React 18**, **Vite**, **Tailwind CSS**, **Axios**, and **React Router v6**.

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run build` | Build for production |
| `npm run lint` | Run ESLint |
| `npm run check:i18n` | Verify `ar.js` and `en.js` locale parity |
| `npm run preview` | Preview production build locally |

## Environment Variables (`.env`)

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend origin (leave empty on Vercel where `vercel.json` proxies `/api/v1`) |
| `VITE_DEV_PROXY_TARGET` | Optional local backend target for Vite dev proxy (e.g. `http://localhost:4000`) |

## Project Structure

```text
src/
  main.jsx          App entry (Providers + Router)
  App.jsx           Application routes
  api/              Axios API modules
  context/          AuthContext, LanguageContext, ToastContext
  components/       Shared UI components
  layouts/          PublicLayout, CitizenLayout, AdminLayout, AgentLayout, RoleLayout
  pages/            Public, Citizen, Admin, Agent, and Shared pages
  utils/            Formatting, validation, role routing, and file download helpers
  locales/          Arabic (ar.js) and English (en.js) translations
  styles/           Tailwind CSS & theme styles
```
