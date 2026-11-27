import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, inArray, like, ne, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { fallbackSettings } from "@/server/defaults";
import type { SiteSettingsData } from "@/lib/types";

const { siteSettings, contentBlocks, categories, collections, garmentModels, portfolioProjects, testimonials } = schema;

export type Category = typeof categories.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type GarmentModel = typeof garmentModels.$inferSelect;
export type PortfolioProject = typeof portfolioProjects.$inferSelect;
export type Testimonial = typeof testimonials.$inferSelect;

export const getSettings = cache(async (): Promise<SiteSettingsData> => {
  try {
    const db = await getDb();
    const row = await db.query.siteSettings.findFirst({ where: eq(siteSettings.id, "site") });
    if (!row) return fallbackSettings;
    // Shallow-merge so newly introduced settings keys always have a value.
    return { ...fallbackSettings, ...row.data, theme: { ...fallbackSettings.theme, ...row.data.theme } };
  } catch (err) {
    console.error("[settings] falling back to defaults:", err);
    return fallbackSettings;
  }
});

export const getContentBlock = cache(async <T = Record<string, unknown>>(key: string): Promise<T | null> => {
  const db = await getDb();
  const row = await db.query.contentBlocks.findFirst({ where: eq(contentBlocks.key, key) });
  return (row?.data as T) ?? null;
});

export const listCategories = cache(async () => {
  const db = await getDb();
  return db.select().from(categories).where(eq(categories.isActive, true)).orderBy(asc(categories.sortOrder));
});

export async function listCollections(opts: { featuredOnly?: boolean } = {}) {
  const db = await getDb();
  const conds = [eq(collections.isPublished, true)];
  if (opts.featuredOnly) conds.push(eq(collections.isFeatured, true));
  return db.select().from(collections).where(and(...conds)).orderBy(asc(collections.sortOrder), desc(collections.year));
}

export async function getCollection(slug: string) {
  const db = await getDb();
  return db.query.collections.findFirst({ where: and(eq(collections.slug, slug), eq(collections.isPublished, true)) });
}

export type ModelSort = "featured" | "newest" | "price-asc" | "price-desc" | "name";
export const MODEL_SORTS: ModelSort[] = ["featured", "newest", "price-asc", "price-desc", "name"];

export async function listModels(opts: {
  categorySlug?: string;
  collectionId?: string;
  q?: string;
  sort?: ModelSort;
  featuredOnly?: boolean;
  limit?: number;
} = {}) {
  const db = await getDb();
  const conds = [eq(garmentModels.isPublished, true)];
  if (opts.collectionId) conds.push(eq(garmentModels.collectionId, opts.collectionId));
  if (opts.featuredOnly) conds.push(eq(garmentModels.isFeatured, true));
  if (opts.categorySlug) {
    // Include the category and its direct children, so parent categories show everything beneath them.
    const cats = await listCategories();
    const root = cats.find((c) => c.slug === opts.categorySlug);
    if (!root) return [];
    const ids = [root.id, ...cats.filter((c) => c.parentId === root.id).map((c) => c.id)];
    conds.push(inArray(garmentModels.categoryId, ids));
  }
  if (opts.q) {
    const term = `%${opts.q.trim().toLowerCase().replace(/[%_]/g, "")}%`;
    // name/summary are JSON text, so a LIKE over the raw JSON matches any language.
    conds.push(or(like(sql`lower(${garmentModels.name})`, term), like(sql`lower(${garmentModels.summary})`, term))!);
  }
  const order = (() => {
    switch (opts.sort) {
      case "newest": return [desc(garmentModels.createdAt)];
      case "price-asc": return [sql`${garmentModels.basePrice} is null`, asc(garmentModels.basePrice)];
      case "price-desc": return [desc(garmentModels.basePrice)];
      case "name": return [asc(sql`json_extract(${garmentModels.name}, '$.en')`)];
      default: return [desc(garmentModels.isFeatured), asc(garmentModels.sortOrder)];
    }
  })();
  const q = db.select().from(garmentModels).where(and(...conds)).orderBy(...order);
  return opts.limit ? q.limit(opts.limit) : q;
}

export async function getModel(slug: string) {
  const db = await getDb();
  return db.query.garmentModels.findFirst({ where: and(eq(garmentModels.slug, slug), eq(garmentModels.isPublished, true)) });
}

export async function relatedModels(model: GarmentModel, limit = 4) {
  const db = await getDb();
  return db.select().from(garmentModels)
    .where(and(eq(garmentModels.isPublished, true), ne(garmentModels.id, model.id),
      model.collectionId ? or(eq(garmentModels.categoryId, model.categoryId), eq(garmentModels.collectionId, model.collectionId)) : eq(garmentModels.categoryId, model.categoryId)))
    .orderBy(desc(garmentModels.isFeatured), asc(garmentModels.sortOrder))
    .limit(limit);
}

export async function listPortfolio(opts: { categorySlug?: string; style?: string; featuredOnly?: boolean; limit?: number } = {}) {
  const db = await getDb();
  const conds = [eq(portfolioProjects.isPublished, true)];
  if (opts.featuredOnly) conds.push(eq(portfolioProjects.isFeatured, true));
  if (opts.categorySlug) {
    const cats = await listCategories();
    const root = cats.find((c) => c.slug === opts.categorySlug);
    if (!root) return [];
    const ids = [root.id, ...cats.filter((c) => c.parentId === root.id).map((c) => c.id)];
    conds.push(inArray(portfolioProjects.categoryId, ids));
  }
  if (opts.style) {
    conds.push(sql`exists (select 1 from json_each(${portfolioProjects.styles}) where json_each.value = ${opts.style})`);
  }
  const q = db.select().from(portfolioProjects).where(and(...conds)).orderBy(desc(portfolioProjects.isFeatured), asc(portfolioProjects.sortOrder));
  return opts.limit ? q.limit(opts.limit) : q;
}

export async function portfolioStyles() {
  const db = await getDb();
  const rows = await db.select({ styles: portfolioProjects.styles }).from(portfolioProjects).where(eq(portfolioProjects.isPublished, true));
  return [...new Set(rows.flatMap((r) => r.styles))].sort();
}

export async function getProject(slug: string) {
  const db = await getDb();
  return db.query.portfolioProjects.findFirst({ where: and(eq(portfolioProjects.slug, slug), eq(portfolioProjects.isPublished, true)) });
}

export async function listTestimonials() {
  const db = await getDb();
  return db.select().from(testimonials).where(eq(testimonials.isPublished, true)).orderBy(asc(testimonials.sortOrder));
}
