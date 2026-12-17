import "server-only";

import { mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { migrate as migrateNeon } from "drizzle-orm/neon-http/migrator";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import { neon } from "@neondatabase/serverless";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * The query surface used by the app is identical across the PGlite, Neon HTTP,
 * and postgres.js drivers. We type everything against the PGlite database and
 * cast at the adapter boundary.
 */
export type Database = PgliteDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __lifepilotDb?: Promise<Database>;
};

function migrationsFolder() {
  return path.join(process.cwd(), "drizzle");
}

function localDataDir() {
  if (process.env.PGLITE_DATA_DIR) return process.env.PGLITE_DATA_DIR;
  // Keep the embedded database out of synced folders (OneDrive, iCloud, etc.).
  // Cloud placeholders can dehydrate the Postgres data files and break locking.
  if (process.platform === "win32") {
    const base = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    return path.join(base, "lifepilot", "pglite");
  }
  if (process.env.XDG_DATA_HOME) {
    return path.join(process.env.XDG_DATA_HOME, "lifepilot", "pglite");
  }
  return path.join(os.homedir(), ".local", "share", "lifepilot", "pglite");
}

function isNeonUrl(url: string) {
  return /(^|[@.])neon\.tech([:/]|$)/i.test(url);
}

async function createDatabase(): Promise<Database> {
  const url = process.env.DATABASE_URL?.trim();

  if (url) {
    if (isNeonUrl(url)) {
      const db = drizzleNeon(neon(url), { schema });
      if (process.env.DB_AUTO_MIGRATE === "true") {
        await migrateNeon(db, { migrationsFolder: migrationsFolder() });
      }
      return db as unknown as Database;
    }

    const client = postgres(url, { max: 5, prepare: false });
    const db = drizzlePostgres(client, { schema });
    if (process.env.DB_AUTO_MIGRATE === "true") {
      await migratePostgres(db, { migrationsFolder: migrationsFolder() });
    }
    return db as unknown as Database;
  }

  // Serverless/production without a hosted DB: use an ephemeral PGlite store so the
  // app can boot and be previewed. Data is not durable; set DATABASE_URL for persistence.
  if (process.env.VERCEL || process.env.REQUIRE_REMOTE_DB === "true") {
    const dataDir = path.join(os.tmpdir(), "lifepilot-pglite");
    mkdirSync(dataDir, { recursive: true });
    const client = new PGlite(dataDir);
    const db = drizzlePglite(client, { schema });
    await migratePglite(db, { migrationsFolder: migrationsFolder() });
    return db as unknown as Database;
  }

  const dataDir = localDataDir();
  mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  const db = drizzlePglite(client, { schema });
  try {
    await migratePglite(db, { migrationsFolder: migrationsFolder() });
  } catch (error) {
    throw new Error(
      `The local PGlite database at ${dataDir} could not start. Stop any other dev server using it; if none is running, delete that folder and restart. (${error instanceof Error ? error.message : String(error)})`,
      { cause: error },
    );
  }
  return db as unknown as Database;
}

export function getDb(): Promise<Database> {
  if (!globalForDb.__lifepilotDb) {
    globalForDb.__lifepilotDb = createDatabase().catch((error) => {
      delete globalForDb.__lifepilotDb;
      throw error;
    });
  }
  return globalForDb.__lifepilotDb;
}

export async function closeDb() {
  if (!globalForDb.__lifepilotDb) return;
  try {
    const db = await globalForDb.__lifepilotDb;
    const client = (db as unknown as { $client?: { close?: () => Promise<void> } }).$client;
    await client?.close?.();
  } finally {
    delete globalForDb.__lifepilotDb;
  }
}

export { schema };
