import { sql } from "drizzle-orm";
import { resolveProviderRuntime } from "@/lib/ai/config";
import { isLocalModelServerRunning } from "@/lib/ai/local-status";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public liveness/readiness probe for uptime monitors.
 * It never exposes user data, keys, or model names.
 */
export async function GET() {
  let database: "ok" | "error" = "ok";

  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
  } catch {
    database = "error";
  }

  const runtime = resolveProviderRuntime();
  const localAvailable =
    runtime.provider === "ollama" ? await isLocalModelServerRunning() : undefined;
  const localIssue = runtime.provider === "ollama" && localAvailable === false;
  const healthy = database === "ok";

  return Response.json(
    {
      status: healthy ? (localIssue ? "degraded" : "ok") : "error",
      service: "lifepilot-ai",
      database,
      ai: {
        provider: runtime.provider,
        demo: runtime.demo,
        configured: runtime.configured,
        ...(localAvailable === undefined ? {} : { localAvailable }),
      },
      ...(localIssue ? { hint: "Local Ollama offline. Start Ollama or switch provider." } : {}),
      timestamp: new Date().toISOString(),
    },
    {
      status: healthy ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
