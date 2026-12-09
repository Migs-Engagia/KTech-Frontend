import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { validateBuildEnvironment } from "./config/buildEnvironment.js";

export default defineConfig(({ command, mode }) => {
  const localBuild = command === "build" && mode === "local-development";
  // Production and custom deployment modes still require HTTPS configuration.
  if (command === "build" && !localBuild) {
    const env = loadEnv(mode, process.cwd(), "VITE_");
    validateBuildEnvironment(env);
  }
  return {
    plugins: [react()],
    define: localBuild
      ? { "import.meta.env.VITE_API_URL": JSON.stringify("http://localhost:81/api") }
      : {},
    server: {
      host: "0.0.0.0",
      port: 5173,
      strictPort: true,
      watch: { usePolling: true, interval: 100 },
    },
  };
});