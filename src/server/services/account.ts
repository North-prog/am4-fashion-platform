import "server-only";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";

const { orders, savedDesigns, measurementProfiles, measurementRevisions, favorites, notifications, garmentModels } = schema;

export async function unreadCount(userId: string) {
  const db = await getDb();
  const r = await db.select({ n: sql<number>`count(*)` }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return Number(r[0]?.n ?? 0);
}

export async function listOrdersForUser(userId: string) {
  const db = await getDb();
  return db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
}

export async function listSavedDesigns(userId: string) {
  const db = await getDb();
  return db.select().from(savedDesigns).where(eq(savedDesigns.userId, userId)).orderBy(desc(savedDesigns.updatedAt));
}

export async function getSavedDesign(id: string, userId: string) {
  const db = await getDb();
  return db.query.savedDesigns.findFirst({ where: and(eq(savedDesigns.id, id), eq(savedDesigns.userId, userId)) });
}

export async function listMeasurementProfiles(userId: string) {
  const db = await getDb();
  return db.select().from(measurementProfiles).where(eq(measurementProfiles.userId, userId)).orderBy(desc(measurementProfiles.updatedAt));
}

export async function getMeasurementProfile(id: string, userId: string) {
  const db = await getDb();
  const profile = await db.query.measurementProfiles.findFirst({ where: and(eq(measurementProfiles.id, id), eq(measurementProfiles.userId, userId)) });
  if (!profile) return null;
  const revisions = await db.select().from(measurementRevisions).where(eq(measurementRevisions.profileId, id)).orderBy(desc(measurementRevisions.createdAt)).limit(20);
  return { profile, revisions };
}

export async function listFavoriteModels(userId: string) {
  const db = await getDb();
  const favs = await db.select({ modelId: favorites.modelId }).from(favorites).where(eq(favorites.userId, userId)).orderBy(desc(favorites.createdAt));
  if (!favs.length) return [];
  const models = await db.select().from(garmentModels).where(and(inArray(garmentModels.id, favs.map((f) => f.modelId)), eq(garmentModels.isPublished, true)));
  return favs.map((f) => models.find((m) => m.id === f.modelId)).filter((m): m is NonNullable<typeof m> => !!m);
}

export async function isFavorite(userId: string, modelId: string) {
  const db = await getDb();
  return !!(await db.query.favorites.findFirst({ where: and(eq(favorites.userId, userId), eq(favorites.modelId, modelId)) }));
}

export async function listNotifications(userId: string, limit = 50) {
  const db = await getDb();
  return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(limit);
}
