import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

/** Liveness + database check, for uptime monitoring. */
export async function GET() {
  try {
    const db = await getDb();
    await db.run(sql`select 1`);
    return Response.json({ ok: true, db: "ok" });
  } catch (err) {
    console.error("[health]", err);
    return Response.json({ ok: false, db: "unavailable" }, { status: 503 });
  }
}
