"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { guarded, str, ActionError, type ActionState } from "@/server/action-utils";
import { FABRIC_PATTERNS } from "@/server/db/schema";
import type { MediaItem } from "@/lib/types";
import { bool, int, intOrNull, list, localized, localizedOrNull, money, moneyOrNull, num, oneOf, optional, required, slug, text, FieldError } from "./form";

const SILHOUETTES = ["dress", "top", "outerwear", "trousers", "skirt", "suit"] as const;

function refreshAll() {
  revalidatePath("/", "layout");
}

/** Maps SQLite unique-constraint failures to a field error. */
async function unique<T>(field: string, fn: () => Promise<T>) {
  try { return await fn(); } catch (err) {
    if (String((err as Error)?.message ?? err).includes("UNIQUE")) throw new FieldError(field, "already_exists");
    throw err;
  }
}

function imagesFrom(fd: FormData, name: string, existing: MediaItem[] | null | undefined): MediaItem[] | null {
  const raw = text(fd, "images", 4000);
  if (!raw) return existing ?? null;
  const urls = raw.split(/\s+/).filter((u) => /^https:\/\/[^\s"'<>]+$/.test(u) || /^\/[^\s"'<>]+$/.test(u)).slice(0, 12);
  if (!urls.length) throw new FieldError("images", "invalid_url");
  return urls.map((src, i) => ({ src, alt: { en: name }, role: i === 0 ? "cover" : "detail" }));
}

export async function saveModel(_p: ActionState<{ id: string }>, fd: FormData): Promise<ActionState<{ id: string }>> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const id = str(fd, "id") || "";
    const existing = id ? await db.query.garmentModels.findFirst({ where: eq(schema.garmentModels.id, id) }) : undefined;
    if (id && !existing) throw new ActionError("not_found");
    const name = localized(fd, "name", { requireEn: true, max: 160 });
    const priceType = oneOf(fd, "priceType", ["fixed", "from", "quote"] as const);
    const values = {
      slug: slug(fd, "slug"), name, categoryId: required(fd, "categoryId", 64), collectionId: optional(fd, "collectionId", 64),
      summary: localizedOrNull(fd, "summary", 400), description: localizedOrNull(fd, "description", 4000),
      details: text(fd, "details_en", 2000) ? text(fd, "details_en", 2000).split("\n").map((l, i) => ({ en: l.trim(), ...(text(fd, "details_fa", 2000).split("\n")[i]?.trim() ? { fa: text(fd, "details_fa", 2000).split("\n")[i].trim() } : {}) })).filter((d) => d.en) : null,
      images: imagesFrom(fd, name.en, existing?.images),
      priceType, basePrice: priceType === "quote" ? moneyOrNull(fd, "basePrice") : money(fd, "basePrice"),
      currency: required(fd, "currency", 3).toUpperCase(), leadTimeWeeks: intOrNull(fd, "leadTimeWeeks", { min: 1, max: 104 }),
      complexity: int(fd, "complexity", { min: 1, max: 10 }), fabricMeters: num(fd, "fabricMeters", { min: 0, max: 50 }),
      silhouette: oneOf(fd, "silhouette", SILHOUETTES), isCustomizable: bool(fd, "isCustomizable"), isFeatured: bool(fd, "isFeatured"),
      isPublished: bool(fd, "isPublished"), sortOrder: int(fd, "sortOrder", { fallback: 0 }), updatedAt: new Date(),
    };
    const newId = id || `mdl-${crypto.randomUUID().slice(0, 8)}`;
    await unique("slug", async () => {
      if (id) await db.update(schema.garmentModels).set(values).where(eq(schema.garmentModels.id, id));
      else await db.insert(schema.garmentModels).values({ id: newId, ...values });
    });
    refreshAll();
    return { status: "success", data: { id: newId } };
  });
}

export async function saveCategory(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const id = str(fd, "id") || "";
    const parentId = optional(fd, "parentId", 64);
    if (id && parentId === id) throw new FieldError("parentId", "invalid");
    const values = { slug: slug(fd, "slug"), name: localized(fd, "name", { requireEn: true, max: 120 }), description: localizedOrNull(fd, "description", 1000),
      parentId, sortOrder: int(fd, "sortOrder", { fallback: 0 }), isActive: bool(fd, "isActive"), isFeatured: bool(fd, "isFeatured"), updatedAt: new Date() };
    await unique("slug", async () => {
      if (id) await db.update(schema.categories).set(values).where(eq(schema.categories.id, id));
      else await db.insert(schema.categories).values({ id: `cat-${crypto.randomUUID().slice(0, 8)}`, ...values });
    });
    refreshAll();
    return { status: "success" };
  });
}

export async function saveCollection(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const id = str(fd, "id") || "";
    const values = { slug: slug(fd, "slug"), title: localized(fd, "title", { requireEn: true, max: 160 }), subtitle: localizedOrNull(fd, "subtitle", 300),
      description: localizedOrNull(fd, "description", 3000), season: optional(fd, "season", 40), year: intOrNull(fd, "year", { min: 1990, max: 2100 }),
      isFeatured: bool(fd, "isFeatured"), isPublished: bool(fd, "isPublished"), sortOrder: int(fd, "sortOrder", { fallback: 0 }), updatedAt: new Date() };
    await unique("slug", async () => {
      if (id) await db.update(schema.collections).set(values).where(eq(schema.collections.id, id));
      else await db.insert(schema.collections).values({ id: `col-${crypto.randomUUID().slice(0, 8)}`, ...values });
    });
    refreshAll();
    return { status: "success" };
  });
}

export async function saveFabric(_p: ActionState<{ id: string }>, fd: FormData): Promise<ActionState<{ id: string }>> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const id = str(fd, "id") || "";
    const values = {
      slug: slug(fd, "slug"), name: localized(fd, "name", { requireEn: true, max: 120 }), description: localizedOrNull(fd, "description", 1000),
      material: required(fd, "material", 80), composition: optional(fd, "composition", 120), pattern: oneOf(fd, "pattern", FABRIC_PATTERNS),
      weight: optional(fd, "weight", 40), pricePerMeter: money(fd, "pricePerMeter"), stockMeters: num(fd, "stockMeters", { min: 0, max: 100000 }),
      lowStockMeters: num(fd, "lowStockMeters", { min: 0, max: 10000, fallback: 5 }), colorIds: list(fd, "colorIds"), categoryIds: list(fd, "categoryIds"),
      isActive: bool(fd, "isActive"), sortOrder: int(fd, "sortOrder", { fallback: 0 }), updatedAt: new Date(),
    };
    const newId = id || `fab-${crypto.randomUUID().slice(0, 8)}`;
    await unique("slug", async () => {
      if (id) await db.update(schema.fabrics).set(values).where(eq(schema.fabrics.id, id));
      else await db.insert(schema.fabrics).values({ id: newId, ...values });
    });
    revalidatePath("/[locale]/admin", "layout"); revalidatePath("/[locale]/studio", "page");
    return { status: "success", data: { id: newId } };
  });
}

/** Adds or removes metres of stock (e.g. a delivery arrived, an offcut was used). */
export async function adjustStock(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const id = required(fd, "id", 64);
    const f = await db.query.fabrics.findFirst({ where: eq(schema.fabrics.id, id) });
    if (!f) throw new ActionError("not_found");
    const delta = num(fd, "delta", { min: -100000, max: 100000 });
    await db.update(schema.fabrics).set({ stockMeters: Math.max(0, Math.round((f.stockMeters + delta) * 10) / 10), updatedAt: new Date() }).where(eq(schema.fabrics.id, id));
    revalidatePath("/[locale]/admin", "layout");
    return { status: "success" };
  });
}

export async function saveColor(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const id = str(fd, "id") || "";
    const hex = required(fd, "hex", 7);
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new FieldError("hex", "invalid");
    const values = { name: localized(fd, "name", { requireEn: true, max: 60 }), hex: hex.toLowerCase(), isActive: bool(fd, "isActive"), sortOrder: int(fd, "sortOrder", { fallback: 0 }), updatedAt: new Date() };
    if (id) await db.update(schema.colors).set(values).where(eq(schema.colors.id, id));
    else await db.insert(schema.colors).values({ id: `clr-${crypto.randomUUID().slice(0, 8)}`, ...values });
    revalidatePath("/[locale]/admin", "layout");
    return { status: "success" };
  });
}

export async function saveOptionGroup(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const id = str(fd, "id") || "";
    const key = slug(fd, "key");
    const values = { key, name: localized(fd, "name", { requireEn: true, max: 80 }), help: localizedOrNull(fd, "help", 400),
      previewSlot: optional(fd, "previewSlot", 20), silhouettes: list(fd, "silhouettes").filter((s) => (SILHOUETTES as readonly string[]).includes(s)),
      categoryIds: list(fd, "categoryIds"), isRequired: bool(fd, "isRequired"), isActive: bool(fd, "isActive"), sortOrder: int(fd, "sortOrder", { fallback: 0 }), updatedAt: new Date() };
    await unique("key", async () => {
      if (id) await db.update(schema.optionGroups).set(values).where(eq(schema.optionGroups.id, id));
      else await db.insert(schema.optionGroups).values({ id: `og-${key}`, ...values });
    });
    revalidatePath("/[locale]/admin", "layout"); revalidatePath("/[locale]/studio", "page");
    return { status: "success" };
  });
}

export async function saveOption(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const id = str(fd, "id") || "";
    const groupId = required(fd, "groupId", 64);
    const group = await db.query.optionGroups.findFirst({ where: eq(schema.optionGroups.id, groupId) });
    if (!group) throw new ActionError("not_found");
    const key = slug(fd, "key");
    const isDefault = bool(fd, "isDefault");
    const values = { groupId, key, name: localized(fd, "name", { requireEn: true, max: 80 }), priceDelta: money(fd, "priceDelta", { fallback: 0 }),
      complexityDelta: int(fd, "complexityDelta", { min: 0, max: 10, fallback: 0 }), leadTimeDays: int(fd, "leadTimeDays", { min: 0, max: 365, fallback: 0 }),
      previewValue: optional(fd, "previewValue", 40), isDefault, isActive: bool(fd, "isActive"), sortOrder: int(fd, "sortOrder", { fallback: 0 }), updatedAt: new Date() };
    // Only one default per group.
    if (isDefault) await db.update(schema.options).set({ isDefault: false }).where(eq(schema.options.groupId, groupId));
    if (id) await db.update(schema.options).set(values).where(eq(schema.options.id, id));
    else await db.insert(schema.options).values({ id: `opt-${group.key}-${key}-${crypto.randomUUID().slice(0, 4)}`, ...values });
    revalidatePath("/[locale]/admin", "layout"); revalidatePath("/[locale]/studio", "page");
    return { status: "success" };
  });
}

export async function saveMeasurementField(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const id = str(fd, "id") || "";
    const key = slug(fd, "key").replace(/-/g, "_");
    const values = { key, label: localized(fd, "label", { requireEn: true, max: 80 }), instructions: localizedOrNull(fd, "instructions", 400),
      kind: oneOf(fd, "kind", ["length", "weight"] as const), categoryIds: list(fd, "categoryIds"), isRequired: bool(fd, "isRequired"),
      isActive: bool(fd, "isActive"), sortOrder: int(fd, "sortOrder", { fallback: 0 }), updatedAt: new Date() };
    await unique("key", async () => {
      if (id) await db.update(schema.measurementFields).set(values).where(eq(schema.measurementFields.id, id));
      else await db.insert(schema.measurementFields).values({ id: `mf-${key}`, ...values });
    });
    revalidatePath("/[locale]/admin", "layout");
    return { status: "success" };
  });
}
