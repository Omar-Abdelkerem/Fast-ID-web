// main.jsx: starts the React app and wraps it in the 3 Contexts (Language, Toast, Auth) and Router.
// Uses plain React only — no external state, form, translation or service-worker libraries.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./styles/index.css";
import "./styles/fid-dark.css";
import App from "./App";
import RootErrorBoundary from "./components/RootErrorBoundary";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { ToastProvider } from "./context/ToastContext";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RootErrorBoundary>
      <LanguageProvider>
        <ToastProvider>
          <BrowserRouter basename={basePath}>
            <AuthProvider>
              <App />
            </AuthProvider>
          </BrowserRouter>
        </ToastProvider>
      </LanguageProvider>
    </RootErrorBoundary>
  </StrictMode>
);
