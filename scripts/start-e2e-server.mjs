import { spawn } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Starts the Next.js dev server for Playwright with a throwaway PGlite database.
 * A fresh database each run avoids stale embedded-Postgres locks and keeps test
 * conversations out of the local development database.
 */
const dataDir = path.join(os.tmpdir(), "lifepilot-e2e-pglite");
rmSync(dataDir, { recursive: true, force: true });
mkdirSync(dataDir, { recursive: true });

const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const child = spawn(process.execPath, [nextBin, "dev"], {
  stdio: "inherit",
  env: {
    ...process.env,
    PGLITE_DATA_DIR: dataDir,
    // Tests must be deterministic and must not depend on a local Ollama server.
    AI_PROVIDER: "mock",
    AI_MODEL: "lifepilot-demo-v1",
  },
});

child.on("exit", (code) => process.exit(code ?? 0));

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
