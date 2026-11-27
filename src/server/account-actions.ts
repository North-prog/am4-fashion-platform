"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { guarded, obj, str, ActionError, type ActionState } from "@/server/action-utils";
import { measurementProfileSchema, passwordSchema, profileSchema } from "@/server/validation/account";
import { listMeasurementFields } from "@/server/services/studio";
import { RANGES, toCanonical } from "@/lib/units";

export async function updateProfile(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const user = await requireUser();
    const data = profileSchema.parse(obj(fd));
    const db = await getDb();
    await db.update(schema.users).set({ ...data, phone: data.phone ?? null, country: data.country ?? null, updatedAt: new Date() }).where(eq(schema.users.id, user.id));
    revalidatePath("/", "layout");
    return { status: "success" };
  });
}

export async function changePassword(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const user = await requireUser();
    const data = passwordSchema.parse(obj(fd));
    const db = await getDb();
    const row = await db.query.users.findFirst({ where: eq(schema.users.id, user.id) });
    if (!row || !(await verifyPassword(data.current, row.passwordHash))) return { status: "error", errors: { current: "password_wrong" } };
    await db.update(schema.users).set({ passwordHash: await hashPassword(data.next), updatedAt: new Date() }).where(eq(schema.users.id, user.id));
    return { status: "success" };
  });
}

/** Parses `m_<fieldKey>` inputs into canonical units, validating plausible ranges. */
export async function parseMeasurements(fd: FormData, unitSystem: "metric" | "imperial") {
  const fields = await listMeasurementFields();
  const values: Record<string, number> = {};
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const raw = (str(fd, `m_${f.key}`) ?? "").trim().replace(",", ".").replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
    if (!raw) { if (f.isRequired) errors[`m_${f.key}`] = "required"; continue; }
    const n = Number(raw);
    const canonical = toCanonical(n, f.kind, unitSystem);
    const [min, max] = RANGES[f.kind];
    if (!Number.isFinite(n) || canonical < min || canonical > max) { errors[`m_${f.key}`] = "measurement_range"; continue; }
    values[f.key] = Math.round(canonical * 10) / 10;
  }
  return { values, errors };
}

export async function saveMeasurementProfile(_p: ActionState, fd: FormData): Promise<ActionState<{ id: string }>> {
  return guarded(async () => {
    const user = await requireUser();
    const data = measurementProfileSchema.parse(obj(fd));
    const { values, errors } = await parseMeasurements(fd, data.unitSystem);
    if (Object.keys(errors).length) return { status: "error", errors };
    const db = await getDb();
    let id = data.id;
    if (id) {
      const existing = await db.query.measurementProfiles.findFirst({ where: and(eq(schema.measurementProfiles.id, id), eq(schema.measurementProfiles.userId, user.id)) });
      if (!existing) throw new ActionError("not_found");
      await db.update(schema.measurementProfiles)
        .set({ name: data.name, unitSystem: data.unitSystem, notes: data.notes ?? null, values, updatedAt: new Date(),
          // Changed values need to be verified again by the atelier.
          ...(JSON.stringify(existing.values) !== JSON.stringify(values) ? { verifiedAt: null, verifiedBy: null } : {}) })
        .where(eq(schema.measurementProfiles.id, id));
    } else {
      const count = (await db.select({ id: schema.measurementProfiles.id }).from(schema.measurementProfiles).where(eq(schema.measurementProfiles.userId, user.id))).length;
      if (count >= 20) throw new ActionError("too_many_profiles");
      id = crypto.randomUUID();
      await db.insert(schema.measurementProfiles).values({ id, userId: user.id, name: data.name, unitSystem: data.unitSystem, notes: data.notes, values });
    }
    await db.insert(schema.measurementRevisions).values({ id: crypto.randomUUID(), profileId: id, values, changedBy: user.id });
    revalidatePath("/[locale]/account", "layout");
    return { status: "success", data: { id } };
  });
}

export async function deleteMeasurementProfile(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (!id) return;
  const db = await getDb();
  await db.delete(schema.measurementProfiles).where(and(eq(schema.measurementProfiles.id, id), eq(schema.measurementProfiles.userId, user.id)));
  revalidatePath("/[locale]/account", "layout");
}

export async function toggleFavorite(_p: ActionState, fd: FormData): Promise<ActionState<{ favorite: boolean }>> {
  return guarded(async () => {
    const user = await requireUser();
    const modelId = str(fd, "modelId");
    if (!modelId) throw new ActionError("not_found");
    const db = await getDb();
    const model = await db.query.garmentModels.findFirst({ where: eq(schema.garmentModels.id, modelId), columns: { id: true } });
    if (!model) throw new ActionError("not_found");
    const where = and(eq(schema.favorites.userId, user.id), eq(schema.favorites.modelId, modelId));
    const existing = await db.query.favorites.findFirst({ where });
    if (existing) await db.delete(schema.favorites).where(where);
    else await db.insert(schema.favorites).values({ userId: user.id, modelId });
    revalidatePath("/[locale]/account/favorites", "page");
    return { status: "success", data: { favorite: !existing } };
  });
}

export async function markNotificationsRead() {
  const user = await requireUser();
  const db = await getDb();
  await db.update(schema.notifications).set({ readAt: new Date() }).where(and(eq(schema.notifications.userId, user.id), isNull(schema.notifications.readAt)));
  revalidatePath("/[locale]/account", "layout");
}
