"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { requireStaff } from "@/server/auth/session";
import { guarded, str, ActionError, type ActionState } from "@/server/action-utils";
import { addEvent, setOrderStatus } from "@/server/services/orders";
import { notifyUser } from "@/server/services/notify";
import { filesFrom, storeUploads } from "@/server/services/files";
import { int, intOrNull, money, optional, required, text } from "./form";

const refresh = (id: string) => { revalidatePath(`/[locale]/admin/orders/${id}`, "page"); revalidatePath("/[locale]/admin", "layout"); revalidatePath("/[locale]/account", "layout"); };

async function staffOrder(fd: FormData) {
  const staff = await requireStaff();
  const id = str(fd, "orderId");
  const db = await getDb();
  const order = id ? await db.query.orders.findFirst({ where: eq(schema.orders.id, id) }) : undefined;
  if (!order) throw new ActionError("not_found");
  const customer = await db.query.users.findFirst({ where: eq(schema.users.id, order.userId), columns: { locale: true } });
  return { staff, order, db, locale: customer?.locale ?? "en" };
}

export async function adminSetStatus(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const { staff, order, locale } = await staffOrder(fd);
    const statusKey = required(fd, "statusKey", 64);
    const message = optional(fd, "message", 1000) ?? undefined;
    await setOrderStatus(order, statusKey, { actorId: staff.id, message, locale });
    refresh(order.id);
    return { status: "success" };
  });
}

/** Sends (or revises) the binding quotation; moves the order to "quotation_sent". */
export async function adminSendQuote(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const { staff, order, locale } = await staffOrder(fd);
    if (order.amountPaid > 0) throw new ActionError("invalid_state");
    const quotedTotal = money(fd, "quotedTotal");
    if (quotedTotal <= 0) throw new ActionError("invalid_number");
    const depositPercent = int(fd, "depositPercent", { min: 0, max: 100 });
    const estimatedWeeks = intOrNull(fd, "estimatedWeeks", { min: 1, max: 104 });
    const dueDate = optional(fd, "dueDate", 10);
    const quoteNote = optional(fd, "quoteNote", 3000);
    await setOrderStatus(order, "quotation_sent", {
      actorId: staff.id, locale,
      message: locale === "fa" ? "پیش‌فاکتور آماده است. لطفاً آن را بررسی و تأیید کنید." : "Your quotation is ready. Please review and accept it in your account.",
      extra: { quotedTotal, depositPercent, estimatedWeeks, dueDate, quoteNote, quotedAt: new Date() },
    });
    await addEvent(order.id, { kind: "quote", actorId: staff.id, message: `Quoted ${(quotedTotal / 100).toFixed(2)} ${order.currency}, deposit ${depositPercent}%`, isInternal: true });
    refresh(order.id);
    return { status: "success" };
  });
}

export async function adminReject(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const { staff, order, locale } = await staffOrder(fd);
    const reason = required(fd, "reason", 1000);
    await setOrderStatus(order, "rejected", { actorId: staff.id, message: reason, locale, extra: { rejectionReason: reason } });
    refresh(order.id);
    return { status: "success" };
  });
}

/** Confirms or rejects a customer-reported payment. Confirming the deposit confirms the order. */
export async function adminReviewPayment(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const { staff, order, db, locale } = await staffOrder(fd);
    const paymentId = required(fd, "paymentId", 64);
    const decision = text(fd, "decision", 10) === "confirm" ? "confirmed" : "rejected";
    const p = await db.query.payments.findFirst({ where: and(eq(schema.payments.id, paymentId), eq(schema.payments.orderId, order.id)) });
    if (!p || p.status !== "pending") throw new ActionError("invalid_state");
    await db.update(schema.payments).set({ status: decision, reviewedBy: staff.id, reviewedAt: new Date(), updatedAt: new Date() }).where(eq(schema.payments.id, p.id));
    if (decision === "confirmed") await applyPayment(order, p.amount, staff.id, locale);
    else {
      await addEvent(order.id, { kind: "payment", actorId: staff.id, message: `Payment ${p.reference ?? ""} could not be confirmed.` });
      await notifyUser(order.userId, { orderId: order.id, href: `/${locale}/account/orders/${order.id}`,
        title: locale === "fa" ? `پرداخت سفارش ${order.number} تأیید نشد` : `Payment for ${order.number} could not be confirmed`,
        body: optional(fd, "note", 500) ?? undefined });
    }
    refresh(order.id);
    return { status: "success" };
  });
}

/** Records a payment received outside the site (cash at the atelier, card terminal). */
export async function adminRecordPayment(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const { staff, order, db, locale } = await staffOrder(fd);
    const amount = money(fd, "amount");
    if (amount <= 0) throw new ActionError("invalid_number");
    const kind = text(fd, "kind", 10) === "refund" ? "refund" : order.amountPaid === 0 ? "deposit" : "balance";
    await db.insert(schema.payments).values({ id: crypto.randomUUID(), orderId: order.id, provider: "manual", kind, amount, currency: order.currency,
      status: "confirmed", reference: optional(fd, "reference", 200), reviewedBy: staff.id, reviewedAt: new Date() });
    if (kind === "refund") {
      await db.update(schema.orders).set({ amountPaid: sql`max(0, ${schema.orders.amountPaid} - ${amount})`, updatedAt: new Date() }).where(eq(schema.orders.id, order.id));
      await addEvent(order.id, { kind: "payment", actorId: staff.id, message: `Refund recorded: ${(amount / 100).toFixed(2)} ${order.currency}` });
    } else await applyPayment(order, amount, staff.id, locale);
    refresh(order.id);
    return { status: "success" };
  });
}

async function applyPayment(order: typeof schema.orders.$inferSelect, amount: number, actorId: string, locale: string) {
  const db = await getDb();
  const paid = order.amountPaid + amount;
  await db.update(schema.orders).set({ amountPaid: paid, updatedAt: new Date() }).where(eq(schema.orders.id, order.id));
  await addEvent(order.id, { kind: "payment", actorId, message: `Payment confirmed: ${(amount / 100).toFixed(2)} ${order.currency}` });
  const deposit = order.quotedTotal != null ? Math.round((order.quotedTotal * order.depositPercent) / 100) : Infinity;
  if (order.statusKey === "awaiting_payment" && paid >= deposit) {
    await setOrderStatus(order, "confirmed", { actorId, locale, message: locale === "fa" ? "پرداخت دریافت شد و سفارش شما تأیید شد." : "Payment received. Your order is confirmed and scheduled for production." });
  } else {
    await notifyUser(order.userId, { orderId: order.id, href: `/${locale}/account/orders/${order.id}`,
      title: locale === "fa" ? `پرداخت سفارش ${order.number} تأیید شد` : `Payment received for ${order.number}` });
  }
}

export async function adminShip(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const { staff, order, locale } = await staffOrder(fd);
    const trackingCarrier = required(fd, "trackingCarrier", 80);
    const trackingNumber = optional(fd, "trackingNumber", 120);
    await setOrderStatus(order, "shipped", { actorId: staff.id, locale, message: [trackingCarrier, trackingNumber].filter(Boolean).join(" "), extra: { trackingCarrier, trackingNumber } });
    refresh(order.id);
    return { status: "success" };
  });
}

export async function adminNote(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const { staff, order } = await staffOrder(fd);
    await addEvent(order.id, { kind: "note", actorId: staff.id, message: required(fd, "note", 2000), isInternal: true });
    refresh(order.id);
    return { status: "success" };
  });
}

export async function adminMessage(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const { staff, order, db, locale } = await staffOrder(fd);
    const body = required(fd, "body", 4000);
    const uploads = filesFrom(fd, "files");
    if (uploads.length) await storeUploads(uploads, { ownerId: staff.id, orderId: order.id, purpose: "staff" });
    await db.insert(schema.orderMessages).values({ id: crypto.randomUUID(), orderId: order.id, authorId: staff.id, fromStaff: true, body });
    await notifyUser(order.userId, { orderId: order.id, href: `/${locale}/account/orders/${order.id}`,
      title: locale === "fa" ? `پیام جدید درباره سفارش ${order.number}` : `New message about ${order.number}`, body });
    refresh(order.id);
    return { status: "success" };
  });
}
