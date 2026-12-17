import "server-only";

import { and, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { usageEvents } from "@/lib/db/schema";
import type { UsageSummary } from "@/types/chat";
import type { ProviderId } from "@/lib/ai/types";

/**
 * Approximate public list prices, in USD per 1M tokens. These are estimates
 * used for the usage dashboard — the provider invoice is the source of truth.
 */
const PRICING: Array<{ match: RegExp; input: number; output: number }> = [
  { match: /^gpt-4\.1-mini/i, input: 0.4, output: 1.6 },
  { match: /^gpt-4\.1-nano/i, input: 0.1, output: 0.4 },
  { match: /^gpt-4\.1/i, input: 2, output: 8 },
  { match: /^gpt-4o-mini/i, input: 0.15, output: 0.6 },
  { match: /^gpt-4o/i, input: 2.5, output: 10 },
  { match: /^o4-mini/i, input: 1.1, output: 4.4 },
  { match: /^claude.*sonnet/i, input: 3, output: 15 },
  { match: /^claude.*haiku/i, input: 0.8, output: 4 },
  { match: /^claude.*opus/i, input: 15, output: 75 },
  { match: /^gemini-2\.5-flash/i, input: 0.3, output: 2.5 },
  { match: /^gemini-2\.5-pro/i, input: 1.25, output: 10 },
  { match: /^gemini-2\.0-flash/i, input: 0.1, output: 0.4 },
  { match: /^llama/i, input: 0, output: 0 },
  { match: /^lifepilot/i, input: 0, output: 0 },
];

export function estimateCostUsd(
  provider: ProviderId | string,
  model: string,
  inputTokens: number,
  outputTokens: number,
) {
  if (provider === "mock" || provider === "ollama") return 0;
  const price = PRICING.find((entry) => entry.match.test(model));
  if (!price) return 0;
  return (inputTokens / 1_000_000) * price.input + (outputTokens / 1_000_000) * price.output;
}

export async function recordUsage(options: {
  userId: string;
  kind: string;
  mode?: string;
  provider?: string;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
}) {
  const db = await getDb();
  const inputTokens = options.inputTokens ?? 0;
  const outputTokens = options.outputTokens ?? 0;
  const cost = estimateCostUsd(
    options.provider ?? "mock",
    options.model ?? "",
    inputTokens,
    outputTokens,
  );

  await db.insert(usageEvents).values({
    userId: options.userId,
    kind: options.kind,
    mode: options.mode,
    provider: options.provider,
    model: options.model,
    inputTokens,
    outputTokens,
    estimatedCostUsd: cost.toFixed(6),
  });
}

export async function getUsageSummary(userId: string): Promise<UsageSummary> {
  const db = await getDb();
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [dayRow] = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(usageEvents)
    .where(
      and(
        eq(usageEvents.userId, userId),
        eq(usageEvents.kind, "chat"),
        gte(usageEvents.createdAt, startOfDay),
      ),
    );

  const [monthRow] = await db
    .select({
      count: sql<number>`count(*)::int`,
      inputTokens: sql<number>`coalesce(sum(${usageEvents.inputTokens}), 0)::int`,
      outputTokens: sql<number>`coalesce(sum(${usageEvents.outputTokens}), 0)::int`,
      cost: sql<string>`coalesce(sum(${usageEvents.estimatedCostUsd}), 0)::text`,
    })
    .from(usageEvents)
    .where(
      and(
        eq(usageEvents.userId, userId),
        eq(usageEvents.kind, "chat"),
        gte(usageEvents.createdAt, startOfMonth),
      ),
    );

  return {
    messagesToday: dayRow?.count ?? 0,
    messagesThisMonth: monthRow?.count ?? 0,
    inputTokens: monthRow?.inputTokens ?? 0,
    outputTokens: monthRow?.outputTokens ?? 0,
    estimatedCostUsd: Number(monthRow?.cost ?? 0),
    dailyLimit: Number(process.env.RATE_LIMIT_PER_DAY || 100),
    minuteLimit: Number(process.env.RATE_LIMIT_PER_MINUTE || 8),
  };
}
