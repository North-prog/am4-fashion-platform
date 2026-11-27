"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { ROLES } from "@/server/db/schema";
import { requireAdmin, requireStaff } from "@/server/auth/session";
import { guarded, str, ActionError, type ActionState } from "@/server/action-utils";
import type { PricingConfig, SiteSettingsData } from "@/lib/types";
import { bool, int, localized, money, num, oneOf, optional, required, slug, text, FieldError } from "./form";

const refresh = () => revalidatePath("/[locale]/admin", "layout");

export async function savePricing(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const data: PricingConfig = {
      currency: required(fd, "currency", 3).toUpperCase(),
      laborPerComplexity: money(fd, "laborPerComplexity"),
      rushMultiplier: num(fd, "rushMultiplier", { min: 1, max: 5 }),
      rushTimeFactor: num(fd, "rushTimeFactor", { min: 0.1, max: 1 }),
      weeksPerExtraComplexity: num(fd, "weeksPerExtraComplexity", { min: 0, max: 10 }),
      depositPercent: int(fd, "depositPercent", { min: 0, max: 100 }),
      fabricAllowance: num(fd, "fabricAllowance", { min: 0, max: 1 }),
    };
    const db = await getDb();
    await db.insert(schema.appConfig).values({ key: "pricing", data }).onConflictDoUpdate({ target: schema.appConfig.key, set: { data, updatedAt: new Date() } });
    revalidatePath("/", "layout");
    return { status: "success" };
  });
}

export async function savePaymentSettings(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const data = { enabled: bool(fd, "enabled"), instructions: localized(fd, "instructions", { max: 3000 }) };
    const db = await getDb();
    await db.insert(schema.appConfig).values({ key: "payments", data }).onConflictDoUpdate({ target: schema.appConfig.key, set: { data, updatedAt: new Date() } });
    revalidatePath("/", "layout");
    return { status: "success" };
  });
}

export async function saveShippingMethod(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const id = str(fd, "id") || "";
    const values = { name: localized(fd, "name", { requireEn: true, max: 120 }), kind: oneOf(fd, "kind", ["pickup", "domestic", "international"] as const),
      price: money(fd, "price", { fallback: 0 }), estimatedDays: optional(fd, "estimatedDays", 20), isActive: bool(fd, "isActive"),
      sortOrder: int(fd, "sortOrder", { fallback: 0 }), updatedAt: new Date() };
    if (id) await db.update(schema.shippingMethods).set(values).where(eq(schema.shippingMethods.id, id));
    else await db.insert(schema.shippingMethods).values({ id: `ship-${crypto.randomUUID().slice(0, 8)}`, ...values });
    revalidatePath("/", "layout");
    return { status: "success" };
  });
}

export async function saveDiscount(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const code = required(fd, "code", 40).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (code.length < 3) throw new FieldError("code", "invalid");
    const type = oneOf(fd, "type", ["percent", "fixed"] as const);
    const value = type === "percent" ? int(fd, "value", { min: 1, max: 100 }) : money(fd, "value");
    const date = (k: string) => { const v = text(fd, k, 10); if (!v) return null; const d = new Date(`${v}T00:00:00Z`); if (Number.isNaN(d.getTime())) throw new FieldError(k, "date_invalid"); return d; };
    const values = { type, value, description: optional(fd, "description", 200), minSubtotal: money(fd, "minSubtotal", { fallback: 0 }),
      maxUses: text(fd, "maxUses", 10) ? int(fd, "maxUses", { min: 1, max: 1e6 }) : null, startsAt: date("startsAt"), endsAt: date("endsAt"),
      isActive: bool(fd, "isActive"), updatedAt: new Date() };
    const existing = await db.query.discountCodes.findFirst({ where: eq(schema.discountCodes.code, code) });
    if (existing) await db.update(schema.discountCodes).set(values).where(eq(schema.discountCodes.code, code));
    else await db.insert(schema.discountCodes).values({ code, ...values });
    refresh();
    return { status: "success" };
  });
}

export async function saveOrderStatus(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const isNew = !str(fd, "existing");
    const key = slug(fd, "key").replace(/-/g, "_");
    const existing = await db.query.orderStatuses.findFirst({ where: eq(schema.orderStatuses.key, key) });
    if (isNew && existing) throw new FieldError("key", "already_exists");
    if (!isNew && !existing) throw new ActionError("not_found");
    const values = { label: localized(fd, "label", { requireEn: true, max: 80 }), description: null, notifyCustomer: bool(fd, "notifyCustomer"),
      // System statuses drive automatic steps, so they always stay active.
      isActive: existing?.isSystem ? true : bool(fd, "isActive"), sortOrder: int(fd, "sortOrder", { fallback: 0 }), updatedAt: new Date() };
    if (existing) await db.update(schema.orderStatuses).set(values).where(eq(schema.orderStatuses.key, key));
    else await db.insert(schema.orderStatuses).values({ key, phase: oneOf(fd, "phase", ["intake", "quote", "payment", "production", "delivery", "closed"] as const, "production"), isTerminal: false, isSystem: false, ...values });
    refresh();
    return { status: "success" };
  });
}

export async function moderateReview(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireStaff();
    const db = await getDb();
    const status = oneOf(fd, "status", ["approved", "rejected", "pending"] as const);
    await db.update(schema.reviews).set({ status, updatedAt: new Date() }).where(eq(schema.reviews.id, required(fd, "id", 64)));
    revalidatePath("/", "layout");
    return { status: "success" };
  });
}

export async function setInboxStatus(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireStaff();
    const db = await getDb();
    const status = oneOf(fd, "status", ["new", "read", "replied", "archived"] as const);
    await db.update(schema.contactMessages).set({ status, updatedAt: new Date() }).where(eq(schema.contactMessages.id, required(fd, "id", 64)));
    refresh();
    return { status: "success" };
  });
}

export async function updateCustomer(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const me = await requireStaff();
    const db = await getDb();
    const id = required(fd, "id", 64);
    const target = await db.query.users.findFirst({ where: eq(schema.users.id, id) });
    if (!target) throw new ActionError("not_found");
    const patch: Partial<typeof schema.users.$inferInsert> = { staffNotes: optional(fd, "staffNotes", 3000), updatedAt: new Date() };
    // Roles and account status are administrator decisions; nobody can change their own role.
    if (fd.has("role")) {
      if (!["admin", "super_admin"].includes(me.role)) throw new ActionError("forbidden");
      const role = oneOf(fd, "role", ROLES);
      if (id === me.id && role !== target.role) throw new ActionError("cannot_change_own_role");
      if ((role === "super_admin" || target.role === "super_admin") && me.role !== "super_admin" && role !== target.role) throw new ActionError("forbidden");
      patch.role = role;
      const active = bool(fd, "isActive");
      if (id === me.id && !active) throw new ActionError("cannot_change_own_role");
      patch.isActive = active;
    }
    await db.update(schema.users).set(patch).where(eq(schema.users.id, id));
    if (patch.isActive === false) await db.delete(schema.sessions).where(eq(schema.sessions.userId, id));
    refresh();
    return { status: "success" };
  });
}

export async function verifyMeasurements(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const me = await requireStaff();
    const db = await getDb();
    const id = required(fd, "id", 64);
    const verify = text(fd, "verify", 5) !== "false";
    await db.update(schema.measurementProfiles).set(verify ? { verifiedAt: new Date(), verifiedBy: me.id } : { verifiedAt: null, verifiedBy: null }).where(eq(schema.measurementProfiles.id, id));
    refresh();
    revalidatePath("/[locale]/account", "layout");
    return { status: "success" };
  });
}

/** Basic business settings: brand, contact details and commerce defaults (nothing is hardcoded). */
export async function saveSiteSettings(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await requireAdmin();
    const db = await getDb();
    const row = await db.query.siteSettings.findFirst({ where: eq(schema.siteSettings.id, "site") });
    if (!row) throw new ActionError("not_found");
    const email = optional(fd, "email", 200);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new FieldError("email", "email_invalid");
    const data: SiteSettingsData = {
      ...row.data,
      brand: { ...row.data.brand, name: localized(fd, "brandName", { requireEn: true, max: 80 }), tagline: localized(fd, "tagline", { max: 200 }) },
      contact: { ...row.data.contact, email: email ?? "", phone: optional(fd, "phone", 40) ?? "", whatsapp: optional(fd, "whatsapp", 40) ?? "",
        address: localized(fd, "address", { max: 400 }), hours: localized(fd, "hours", { max: 400 }) },
      commerce: { ...row.data.commerce, currency: required(fd, "currency", 3).toUpperCase(), units: oneOf(fd, "units", ["metric", "imperial"] as const), shipsInternationally: bool(fd, "shipsInternationally") },
    };
    await db.update(schema.siteSettings).set({ data, updatedAt: new Date() }).where(eq(schema.siteSettings.id, "site"));
    revalidatePath("/", "layout");
    return { status: "success" };
  });
}
