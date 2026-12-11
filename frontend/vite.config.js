import process from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const proxy = {
    "/api": {
      target: env.VITE_API_PROXY_TARGET || "http://localhost:3000",
      changeOrigin: true,
      secure: false,
    },
  };

  return {
    resolve: {
      dedupe: ["react", "react-dom"],
    },
    plugins: [react(), tailwindcss()],
    server: {
      host: "0.0.0.0",
      port: 5173,
      allowedHosts: true,
      proxy,
    },
    preview: {
      host: "0.0.0.0",
      port: 4173,
      allowedHosts: true,
      proxy,
    },
    build: {
      target: "es2022",
      cssCodeSplit: true,
      chunkSizeWarningLimit: 700,
    },
  };
});
