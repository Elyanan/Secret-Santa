import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig(({ mode }) => {
  // Load .env.local (public URL + publishable key only) for the live
  // security tests. Nothing secret is needed or read.
  const env = loadEnv(mode, process.cwd(), "NEXT_PUBLIC_");
  const security = mode === "security";

  return {
    plugins: [react()],
    test: {
      environment: security ? "node" : "jsdom",
      globals: true,
      setupFiles: security ? [] : ["./vitest.setup.ts"],
      include: security ? ["tests/security/**/*.test.ts"] : ["**/*.test.{ts,tsx}"],
      exclude: security ? ["node_modules/**"] : ["node_modules/**", "tests/security/**"],
      env,
      testTimeout: 20_000,
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
      },
    },
  };
});
