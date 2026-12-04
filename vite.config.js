// vite.config.js: plain Vite + React config with optional /api dev proxy (no @/ path alias).
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const devProxyTarget = process.env.VITE_DEV_PROXY_TARGET;

export default defineConfig({
  base: process.env.VITE_BASE_PATH || "/",
  plugins: [react()],
  server: devProxyTarget
    ? {
        proxy: {
          "/api": {
            target: devProxyTarget,
            changeOrigin: true,
          },
        },
      }
    : undefined,
});
