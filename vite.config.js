// vite.config.js: plain Vite + React config with optional /api dev proxy (no @/ path alias).
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const devProxyTarget = loadEnv(mode, process.cwd()).VITE_DEV_PROXY_TARGET;

  return {
    base: process.env.VITE_BASE_PATH || "/",
    plugins: [react()],
    server: devProxyTarget
      ? { proxy: { "/api": { target: devProxyTarget, changeOrigin: true } } }
      : undefined,
  };
});
