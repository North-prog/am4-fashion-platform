import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";

/** Approved reviews for a design, with the author's first name only (privacy). */
export async function approvedReviews(modelId: string, limit = 12) {
  const db = await getDb();
  const rows = await db.select({
    id: schema.reviews.id, rating: schema.reviews.rating, title: schema.reviews.title, body: schema.reviews.body,
    createdAt: schema.reviews.createdAt, name: schema.users.name,
  }).from(schema.reviews).innerJoin(schema.users, eq(schema.users.id, schema.reviews.userId))
    .where(and(eq(schema.reviews.modelId, modelId), eq(schema.reviews.status, "approved")))
    .orderBy(desc(schema.reviews.createdAt)).limit(limit);
  return rows.map(({ name, ...r }) => ({ ...r, authorName: name.split(" ")[0] }));
}
