import "server-only";
import { sql } from "drizzle-orm";
import type { Db } from "@/server/db";
import { schema } from "@/server/db";

/**
 * Fixed-window limiter stored in D1. Returns true when the request is allowed.
 * One atomic upsert per call: a new window resets the counter.
 */
export async function rateLimit(db: Db, key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - (now % windowSeconds);
  const rows = await db.insert(schema.rateLimits)
    .values({ key, count: 1, windowStart })
    .onConflictDoUpdate({
      target: schema.rateLimits.key,
      set: {
        count: sql`case when ${schema.rateLimits.windowStart} = ${windowStart} then ${schema.rateLimits.count} + 1 else 1 end`,
        windowStart,
      },
    })
    .returning({ count: schema.rateLimits.count });
  return (rows[0]?.count ?? 1) <= limit;
}

export async function hashIp(ip: string, salt: string) {
  const data = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}
