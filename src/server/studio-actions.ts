"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { getCurrentUser, requireUser } from "@/server/auth/session";
import { guarded, limit, str, ActionError, type ActionState } from "@/server/action-utils";
import { resolveDesign, listMeasurementFields, getPricingConfig, type DesignInput } from "@/server/services/studio";
import { filesFrom, storeUploads } from "@/server/services/files";
import { addEvent, newOrderNumber } from "@/server/services/orders";
import { notifyStaff, notifyUser } from "@/server/services/notify";
import { addressSchema } from "@/server/validation/account";
import type { MeasurementSnapshot, PriceEstimate } from "@/lib/types";

function designFrom(fd: FormData): DesignInput {
  const selections: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (k.startsWith("opt_") && typeof v === "string" && v) selections[k.slice(4)] = v.slice(0, 64);
  const notes = (str(fd, "notes") ?? "").trim().slice(0, 3000);
  return {
    modelId: str(fd, "modelId") ?? "",
    fabricId: str(fd, "fabricId") || null,
    colorId: str(fd, "colorId") || null,
    selections,
    rush: str(fd, "rush") === "on" || str(fd, "rush") === "true",
    notes: notes || null,
  };
}

/** Authoritative estimate for the studio summary (the client only displays it). */
export async function estimateDesign(_p: ActionState<PriceEstimate>, fd: FormData): Promise<ActionState<PriceEstimate>> {
  return guarded(async () => {
    await limit("estimate", 120, 60);
    const code = (str(fd, "discountCode") ?? "").trim() || undefined;
    const { estimate } = await resolveDesign(designFrom(fd), { discountCode: code, shippingMethodId: str(fd, "shippingMethodId") || undefined });
    return { status: "success", data: estimate };
  });
}

export async function saveDesign(_p: ActionState<{ id: string }>, fd: FormData): Promise<ActionState<{ id: string }>> {
  return guarded(async () => {
    const user = await requireUser();
    const input = designFrom(fd);
    await resolveDesign(input); // validates every choice
    const name = (str(fd, "name") ?? "").trim().slice(0, 80) || "Design";
    const profileId = str(fd, "measurementProfileId") || null;
    const db = await getDb();
    if (profileId) {
      const p = await db.query.measurementProfiles.findFirst({ where: and(eq(schema.measurementProfiles.id, profileId), eq(schema.measurementProfiles.userId, user.id)) });
      if (!p) throw new ActionError("not_found");
    }
    const values = { name, modelId: input.modelId, fabricId: input.fabricId, colorId: input.colorId, selections: input.selections, notes: input.notes, rush: !!input.rush, measurementProfileId: profileId, updatedAt: new Date() };
    let id = str(fd, "designId") || "";
    if (id) {
      const own = await db.query.savedDesigns.findFirst({ where: and(eq(schema.savedDesigns.id, id), eq(schema.savedDesigns.userId, user.id)) });
      if (!own) throw new ActionError("not_found");
      await db.update(schema.savedDesigns).set(values).where(eq(schema.savedDesigns.id, id));
    } else {
      const count = (await db.select({ n: sql<number>`count(*)` }).from(schema.savedDesigns).where(eq(schema.savedDesigns.userId, user.id)))[0]?.n ?? 0;
      if (count >= 50) throw new ActionError("too_many_designs");
      id = crypto.randomUUID();
      await db.insert(schema.savedDesigns).values({ id, userId: user.id, ...values });
    }
    revalidatePath("/[locale]/account/designs", "page");
    return { status: "success", data: { id } };
  });
}

export async function deleteDesign(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (!id) return;
  const db = await getDb();
  await db.delete(schema.savedDesigns).where(and(eq(schema.savedDesigns.id, id), eq(schema.savedDesigns.userId, user.id)));
  revalidatePath("/[locale]/account/designs", "page");
}

export async function submitOrder(_p: ActionState<{ id: string }>, fd: FormData): Promise<ActionState<{ id: string }>> {
  return guarded(async () => {
    const user = await getCurrentUser();
    if (!user) throw new ActionError("unauthenticated");
    await limit("order", 10, 3600);
    if (str(fd, "consent") !== "on") return { status: "error", errors: { consent: "consent_required" } };
    const locale = str(fd, "locale") === "fa" ? "fa" : "en";
    const input = designFrom(fd);
    const discountCode = (str(fd, "discountCode") ?? "").trim().toUpperCase() || undefined;
    const shippingMethodId = str(fd, "shippingMethodId") || undefined;
    if (!shippingMethodId) return { status: "error", errors: { shippingMethodId: "required" } };
    const { model, snapshot, estimate, discount, shipping } = await resolveDesign(input, { discountCode, shippingMethodId });

    let address = undefined;
    if (shipping && shipping.kind !== "pickup") {
      const parsed = addressSchema.safeParse(Object.fromEntries(["name", "line1", "line2", "city", "region", "postalCode", "country", "phone"].map((k) => [k, str(fd, `addr_${k}`) ?? ""])));
      if (!parsed.success) return { status: "error", errors: Object.fromEntries(parsed.error.issues.map((i) => [`addr_${String(i.path[0])}`, i.message])) };
      address = parsed.data;
    }

    const db = await getDb();
    const mode = str(fd, "measurementMode");
    let measurements: MeasurementSnapshot | null = null;
    if (mode === "profile") {
      const pid = str(fd, "measurementProfileId");
      const p = pid ? await db.query.measurementProfiles.findFirst({ where: and(eq(schema.measurementProfiles.id, pid), eq(schema.measurementProfiles.userId, user.id)) }) : undefined;
      if (!p) return { status: "error", errors: { measurementProfileId: "required" } };
      const fields = await listMeasurementFields();
      measurements = { profileId: p.id, name: p.name, unitSystem: p.unitSystem, values: p.values, labels: Object.fromEntries(fields.map((f) => [f.key, f.label])) };
    } else if (mode !== "appointment") {
      return { status: "error", errors: { measurementMode: "required" } };
    }

    const id = crypto.randomUUID();
    const number = newOrderNumber();
    const statusKey = measurements ? "submitted" : "waiting_measurements";
    await db.insert(schema.orders).values({
      id, number, userId: user.id, statusKey, modelId: model.id, designId: str(fd, "designId") || null, design: snapshot, measurements,
      estimate, currency: estimate.currency, rush: !!input.rush, discountCode: discount?.code ?? null, discountAmount: estimate.discount,
      shippingMethodId: shipping?.id ?? null, shippingAmount: estimate.shipping, shippingAddress: address ?? null,
      estimatedWeeks: estimate.weeks, customerNote: input.notes, depositPercent: (await getPricingConfig()).depositPercent,
    });
    if (discount) await db.update(schema.discountCodes).set({ usedCount: sql`${schema.discountCodes.usedCount} + 1` }).where(eq(schema.discountCodes.code, discount.code));

    const uploads = filesFrom(fd, "references");
    if (uploads.length) await storeUploads(uploads, { ownerId: user.id, orderId: id, purpose: "reference" });

    await addEvent(id, { kind: "status", statusKey, actorId: user.id, message: measurements ? undefined : "Customer asked to book a measurement appointment." });
    await notifyUser(user.id, {
      orderId: id, href: `/${locale}/account/orders/${id}`,
      title: locale === "fa" ? `سفارش ${number} ثبت شد` : `Order ${number} received`,
      body: locale === "fa" ? "درخواست شما به آتلیه رسید. پس از بررسی، پیش‌فاکتور برایتان ارسال می‌شود." : "Your request has reached the atelier. We will review it and send you a quotation.",
    });
    await notifyStaff(`New custom order ${number}`, `${user.name} <${user.email}> submitted ${snapshot.modelName.en}. Estimate: ${(estimate.total / 100).toFixed(0)} ${estimate.currency}.`);
    revalidatePath("/[locale]/account", "layout");
    return { status: "success", data: { id } };
  });
}
