/**
 * Runs the shop against scripts/local/server.mjs instead of the live project.
 *
 *   node scripts/local/app.mjs dev|build|start [port]
 *
 * Real environment variables win over .env.local, so nothing here can reach
 * the live database. Production builds go to .next-local*, not .next.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const [mode = "dev", port = "3100"] = process.argv.slice(2);
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
spawn(process.execPath, [next, mode, ...(mode === "build" ? [] : ["-p", port])], {
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54999",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-test-key",
    NEXT_DIST_DIR: mode === "dev" ? ".next-local-dev" : ".next-local",
  },
}).on("exit", (code) => process.exit(code ?? 0));
