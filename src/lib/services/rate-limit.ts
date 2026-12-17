import "server-only";

import { and, eq, gte, lt, sql } from "drizzle-orm";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { getDb } from "@/lib/db";
import { rateLimitHits } from "@/lib/db/schema";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  scope: "minute" | "day" | "window";
  backend: "redis" | "postgres";
}

interface LimiterPair {
  minute: Ratelimit;
  day: Ratelimit;
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __lifepilotLimiters?: LimiterPair | null;
};

function getLimiters(): LimiterPair | null {
  if (globalForRateLimit.__lifepilotLimiters !== undefined) {
    return globalForRateLimit.__lifepilotLimiters;
  }

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    globalForRateLimit.__lifepilotLimiters = null;
    return null;
  }

  const redis = new Redis({ url, token });
  const minuteLimit = Number(process.env.RATE_LIMIT_PER_MINUTE || 8);
  const dayLimit = Number(process.env.RATE_LIMIT_PER_DAY || 100);

  globalForRateLimit.__lifepilotLimiters = {
    minute: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(minuteLimit, "1 m"),
      prefix: "lifepilot:rl:m",
      analytics: false,
    }),
    day: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(dayLimit, "1 d"),
      prefix: "lifepilot:rl:d",
      analytics: false,
    }),
  };
  return globalForRateLimit.__lifepilotLimiters;
}

function secondsUntilTomorrow() {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setHours(24, 0, 0, 0);
  return Math.max(1, Math.ceil((tomorrow.getTime() - now.getTime()) / 1000));
}

async function postgresChatLimit(userId: string): Promise<RateLimitResult> {
  const db = await getDb();
  const minuteLimit = Number(process.env.RATE_LIMIT_PER_MINUTE || 8);
  const dayLimit = Number(process.env.RATE_LIMIT_PER_DAY || 100);
  const now = new Date();
  const startOfMinute = new Date(now.getTime() - 60_000);
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const [counts] = await db
    .select({
      minute: sql<number>`count(*) filter (where ${rateLimitHits.createdAt} >= ${startOfMinute})::int`,
      day: sql<number>`count(*) filter (where ${rateLimitHits.createdAt} >= ${startOfDay})::int`,
    })
    .from(rateLimitHits)
    .where(
      and(
        eq(rateLimitHits.userId, userId),
        eq(rateLimitHits.action, "chat"),
        gte(rateLimitHits.createdAt, startOfDay),
      ),
    );

  const minuteCount = counts?.minute ?? 0;
  const dayCount = counts?.day ?? 0;

  if (dayCount >= dayLimit) {
    return {
      allowed: false,
      limit: dayLimit,
      remaining: 0,
      retryAfterSeconds: secondsUntilTomorrow(),
      scope: "day",
      backend: "postgres",
    };
  }

  if (minuteCount >= minuteLimit) {
    return {
      allowed: false,
      limit: minuteLimit,
      remaining: 0,
      retryAfterSeconds: 60,
      scope: "minute",
      backend: "postgres",
    };
  }

  await db.insert(rateLimitHits).values({ userId, action: "chat" });

  // Opportunistic cleanup so the fallback table stays small.
  if (Math.random() < 0.02) {
    const cutoff = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    await db
      .delete(rateLimitHits)
      .where(and(eq(rateLimitHits.userId, userId), lt(rateLimitHits.createdAt, cutoff)))
      .catch(() => undefined);
  }

  return {
    allowed: true,
    limit: minuteLimit,
    remaining: Math.max(0, minuteLimit - minuteCount - 1),
    retryAfterSeconds: 0,
    scope: "minute",
    backend: "postgres",
  };
}

export async function checkChatRateLimit(userId: string): Promise<RateLimitResult> {
  const limiters = getLimiters();
  if (!limiters) return postgresChatLimit(userId);

  try {
    const [minute, day] = await Promise.all([
      limiters.minute.limit(`chat:${userId}`),
      limiters.day.limit(`chat:${userId}`),
    ]);

    const dayLimit = Number(process.env.RATE_LIMIT_PER_DAY || 100);
    const minuteLimit = Number(process.env.RATE_LIMIT_PER_MINUTE || 8);

    if (!day.success) {
      return {
        allowed: false,
        limit: dayLimit,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((day.reset - Date.now()) / 1000)),
        scope: "day",
        backend: "redis",
      };
    }

    if (!minute.success) {
      return {
        allowed: false,
        limit: minuteLimit,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((minute.reset - Date.now()) / 1000)),
        scope: "minute",
        backend: "redis",
      };
    }

    return {
      allowed: true,
      limit: minuteLimit,
      remaining: minute.remaining,
      retryAfterSeconds: 0,
      scope: "minute",
      backend: "redis",
    };
  } catch (error) {
    console.error("Upstash rate limit failed; using Postgres fallback", error);
    return postgresChatLimit(userId);
  }
}

export async function checkUploadRateLimit(userId: string): Promise<boolean> {
  const db = await getDb();
  const since = new Date(Date.now() - 60_000);
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(rateLimitHits)
    .where(
      and(
        eq(rateLimitHits.userId, userId),
        eq(rateLimitHits.action, "upload"),
        gte(rateLimitHits.createdAt, since),
      ),
    );

  if ((row?.count ?? 0) >= 12) return false;
  await db.insert(rateLimitHits).values({ userId, action: "upload" });
  return true;
}
