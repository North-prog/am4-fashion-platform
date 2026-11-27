import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { DEFAULT_PRICING, estimatePrice } from "@/lib/pricing";
import type { DesignSnapshot, PriceEstimate, PricingConfig } from "@/lib/types";

const { fabrics, colors, optionGroups, options, measurementFields, shippingMethods, discountCodes, appConfig, garmentModels, categories } = schema;

export type Fabric = typeof fabrics.$inferSelect;
export type Color = typeof colors.$inferSelect;
export type OptionGroup = typeof optionGroups.$inferSelect & { options: (typeof options.$inferSelect)[] };
export type MeasurementField = typeof measurementFields.$inferSelect;
export type ShippingMethod = typeof shippingMethods.$inferSelect;

export async function getPricingConfig(): Promise<PricingConfig> {
  const db = await getDb();
  const row = await db.query.appConfig.findFirst({ where: eq(appConfig.key, "pricing") });
  return { ...DEFAULT_PRICING, ...((row?.data as PricingConfig) ?? {}) };
}

export async function listColors(includeInactive = false) {
  const db = await getDb();
  const q = db.select().from(colors).orderBy(asc(colors.sortOrder));
  return includeInactive ? q : q.where(eq(colors.isActive, true));
}

export async function listFabrics(includeInactive = false) {
  const db = await getDb();
  const q = db.select().from(fabrics).orderBy(asc(fabrics.sortOrder));
  return includeInactive ? q : q.where(eq(fabrics.isActive, true));
}

export async function listOptionGroups(includeInactive = false): Promise<OptionGroup[]> {
  const db = await getDb();
  const [groups, opts] = await Promise.all([
    db.select().from(optionGroups).orderBy(asc(optionGroups.sortOrder)),
    db.select().from(options).orderBy(asc(options.sortOrder)),
  ]);
  return groups
    .filter((g) => includeInactive || g.isActive)
    .map((g) => ({ ...g, options: opts.filter((o) => o.groupId === g.id && (includeInactive || o.isActive)) }));
}

/** Category ids that apply to a model: its own category plus its ancestors. */
export async function categoryLineage(categoryId: string) {
  const db = await getDb();
  const all = await db.select({ id: categories.id, parentId: categories.parentId }).from(categories);
  const ids: string[] = [];
  let cur: string | null | undefined = categoryId;
  while (cur && !ids.includes(cur)) { ids.push(cur); cur = all.find((c) => c.id === cur)?.parentId; }
  return ids;
}

const applies = (list: string[], ids: string[]) => list.length === 0 || list.some((x) => ids.includes(x));

/** Everything the studio needs for one model, filtered by its silhouette and category. */
export async function studioDataForModel(model: typeof garmentModels.$inferSelect) {
  const lineage = await categoryLineage(model.categoryId);
  const [allFabrics, allColors, groups, fields, config] = await Promise.all([
    listFabrics(), listColors(), listOptionGroups(), listMeasurementFields(), getPricingConfig(),
  ]);
  return {
    fabrics: allFabrics.filter((f) => applies(f.categoryIds, lineage) && f.stockMeters > 0),
    colors: allColors,
    groups: groups.filter((g) => applies(g.categoryIds, lineage) && (g.silhouettes.length === 0 || g.silhouettes.includes(model.silhouette)) && g.options.length > 0),
    fields: fields.filter((f) => applies(f.categoryIds, lineage)),
    config,
  };
}

export async function listMeasurementFields(includeInactive = false) {
  const db = await getDb();
  const q = db.select().from(measurementFields).orderBy(asc(measurementFields.sortOrder));
  return includeInactive ? q : q.where(eq(measurementFields.isActive, true));
}

export async function listShippingMethods(includeInactive = false) {
  const db = await getDb();
  const q = db.select().from(shippingMethods).orderBy(asc(shippingMethods.sortOrder));
  return includeInactive ? q : q.where(eq(shippingMethods.isActive, true));
}

/** Returns the discount if the code is active, in its date window, under its use limit and min subtotal. */
export async function findValidDiscount(code: string | undefined, subtotal: number) {
  if (!code) return null;
  const db = await getDb();
  const d = await db.query.discountCodes.findFirst({ where: eq(discountCodes.code, code.trim().toUpperCase()) });
  const now = new Date();
  if (!d || !d.isActive) return null;
  if (d.startsAt && d.startsAt > now) return null;
  if (d.endsAt && d.endsAt < now) return null;
  if (d.maxUses != null && d.usedCount >= d.maxUses) return null;
  if (subtotal < d.minSubtotal) return null;
  return d;
}

export type DesignInput = {
  modelId: string;
  fabricId?: string | null;
  colorId?: string | null;
  selections: Record<string, string>;
  rush?: boolean;
  notes?: string | null;
};

export class DesignError extends Error {}

/**
 * Validates a design against the database and returns its snapshot and an authoritative price estimate.
 * Unknown or inactive choices are rejected; required groups fall back to their default option.
 */
export async function resolveDesign(input: DesignInput, extras: { discountCode?: string; shippingMethodId?: string } = {}) {
  const db = await getDb();
  const model = await db.query.garmentModels.findFirst({ where: and(eq(garmentModels.id, input.modelId), eq(garmentModels.isPublished, true)) });
  if (!model || !model.isCustomizable) throw new DesignError("model_unavailable");
  const data = await studioDataForModel(model);

  const fabric = input.fabricId ? data.fabrics.find((f) => f.id === input.fabricId) : undefined;
  if (input.fabricId && !fabric) throw new DesignError("fabric_unavailable");
  const color = input.colorId ? data.colors.find((c) => c.id === input.colorId) : undefined;
  if (input.colorId && !color) throw new DesignError("color_unavailable");
  if (fabric && color && fabric.colorIds.length > 0 && !fabric.colorIds.includes(color.id)) throw new DesignError("color_unavailable");

  const chosen: DesignSnapshot["selections"] = [];
  const chosenOptions: (typeof options.$inferSelect)[] = [];
  for (const g of data.groups) {
    const key = input.selections[g.key];
    let opt = key ? g.options.find((o) => o.key === key) : undefined;
    if (key && !opt) throw new DesignError("option_unavailable");
    if (!opt && g.isRequired) opt = g.options.find((o) => o.isDefault) ?? g.options[0];
    if (!opt) continue;
    chosenOptions.push(opt);
    chosen.push({ groupKey: g.key, groupName: g.name, optionKey: opt.key, optionName: opt.name, previewSlot: g.previewSlot, previewValue: opt.previewValue });
  }

  const shipping = extras.shippingMethodId ? (await listShippingMethods()).find((s) => s.id === extras.shippingMethodId) : undefined;
  if (extras.shippingMethodId && !shipping) throw new DesignError("shipping_unavailable");

  const pricingInput = {
    model: { basePrice: model.basePrice, priceType: model.priceType, complexity: model.complexity, fabricMeters: model.fabricMeters, leadTimeWeeks: model.leadTimeWeeks },
    fabric: fabric ? { pricePerMeter: fabric.pricePerMeter } : null,
    options: chosenOptions.map((o) => ({ priceDelta: o.priceDelta, complexityDelta: o.complexityDelta, leadTimeDays: o.leadTimeDays, name: o.name })),
    config: { ...data.config, currency: model.currency || data.config.currency },
    rush: !!input.rush,
  };
  const pre = estimatePrice(pricingInput);
  const discount = await findValidDiscount(extras.discountCode, pre.subtotal);
  if (extras.discountCode && !discount) throw new DesignError("discount_invalid");
  const estimate: PriceEstimate = estimatePrice({ ...pricingInput, discount: discount ? { type: discount.type, value: discount.value } : null, shipping: shipping?.price ?? 0 });

  const snapshot: DesignSnapshot = {
    modelId: model.id, modelName: model.name, silhouette: model.silhouette,
    fabric: fabric ? { id: fabric.id, name: fabric.name, material: fabric.material, pattern: fabric.pattern, pricePerMeter: fabric.pricePerMeter } : undefined,
    color: color ? { id: color.id, name: color.name, hex: color.hex } : undefined,
    selections: chosen,
    notes: input.notes ?? undefined,
  };
  return { model, snapshot, estimate, discount, shipping, fabric, config: data.config };
}

export async function getModelsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  const db = await getDb();
  return db.select().from(garmentModels).where(inArray(garmentModels.id, ids));
}

/**
 * Everything the interactive studio needs in one round of queries: customisable models with the
 * fabric, option-group and measurement-field keys that apply to each (same rules as studioDataForModel).
 */
export async function studioCatalog() {
  const db = await getDb();
  const [models, cats, allFabrics, allColors, groups, fields, config, shipping] = await Promise.all([
    db.select().from(garmentModels).where(and(eq(garmentModels.isPublished, true), eq(garmentModels.isCustomizable, true))).orderBy(asc(garmentModels.sortOrder)),
    db.select({ id: categories.id, parentId: categories.parentId, name: categories.name, slug: categories.slug, sortOrder: categories.sortOrder }).from(categories).orderBy(asc(categories.sortOrder)),
    listFabrics(), listColors(), listOptionGroups(), listMeasurementFields(), getPricingConfig(), listShippingMethods(),
  ]);
  const lineageOf = (id: string) => {
    const ids: string[] = [];
    let cur: string | null | undefined = id;
    while (cur && !ids.includes(cur)) { ids.push(cur); cur = cats.find((c) => c.id === cur)?.parentId; }
    return ids;
  };
  const fabrics = allFabrics.filter((f) => f.stockMeters > 0);
  return {
    config, colors: allColors, fabrics, groups: groups.filter((g) => g.options.length > 0), fields, shipping,
    categories: cats.filter((c) => !c.parentId),
    models: models.map((m) => {
      const lineage = lineageOf(m.categoryId);
      return {
        model: m,
        rootCategoryId: lineage[lineage.length - 1],
        fabricIds: fabrics.filter((f) => applies(f.categoryIds, lineage)).map((f) => f.id),
        groupKeys: groups.filter((g) => g.options.length > 0 && applies(g.categoryIds, lineage) && (g.silhouettes.length === 0 || g.silhouettes.includes(m.silhouette))).map((g) => g.key),
        fieldKeys: fields.filter((f) => applies(f.categoryIds, lineage)).map((f) => f.key),
      };
    }),
  };
}
export type StudioCatalog = Awaited<ReturnType<typeof studioCatalog>>;
