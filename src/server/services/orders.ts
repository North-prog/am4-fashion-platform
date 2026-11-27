import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { notifyUser } from "./notify";
import { tr } from "@/lib/i18n-utils";

const { orders, orderStatuses, orderEvents, orderMessages, payments, files } = schema;
export type Order = typeof orders.$inferSelect;
export type OrderStatus = typeof orderStatuses.$inferSelect;

export async function listStatuses(includeInactive = false) {
  const db = await getDb();
  const q = db.select().from(orderStatuses).orderBy(asc(orderStatuses.sortOrder));
  return includeInactive ? q : q.where(eq(orderStatuses.isActive, true));
}

export function newOrderNumber() {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(3))).map((b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  return `AM4-${ymd}-${rand}`;
}

export async function addEvent(orderId: string, e: { kind: (typeof orderEvents.$inferInsert)["kind"]; statusKey?: string; message?: string; actorId?: string; isInternal?: boolean }) {
  const db = await getDb();
  await db.insert(orderEvents).values({ id: crypto.randomUUID(), orderId, ...e });
}

/**
 * Moves an order to a status, records the event and notifies the customer when the status says so.
 * `extra` lets callers update other columns in the same write.
 */
export async function setOrderStatus(order: Pick<Order, "id" | "number" | "userId">, statusKey: string, opts: { actorId?: string; message?: string; extra?: Partial<typeof orders.$inferInsert>; locale?: string } = {}) {
  const db = await getDb();
  const status = await db.query.orderStatuses.findFirst({ where: eq(orderStatuses.key, statusKey) });
  if (!status) throw new Error(`Unknown status ${statusKey}`);
  await db.update(orders).set({ statusKey, updatedAt: new Date(), ...(opts.extra ?? {}) }).where(eq(orders.id, order.id));
  await addEvent(order.id, { kind: "status", statusKey, message: opts.message, actorId: opts.actorId });
  if (statusKey === "confirmed") await reserveFabric(order.id);
  if (status.notifyCustomer) {
    const locale = opts.locale ?? "en";
    await notifyUser(order.userId, {
      orderId: order.id,
      title: locale === "fa" ? `سفارش ${order.number}: ${tr(status.label, "fa")}` : `Order ${order.number}: ${tr(status.label, "en")}`,
      body: opts.message,
      href: `/${locale}/account/orders/${order.id}`,
    });
  }
}

export async function getOrderForUser(orderId: string, userId: string) {
  const db = await getDb();
  return db.query.orders.findFirst({ where: and(eq(orders.id, orderId), eq(orders.userId, userId)) });
}

export async function orderTimeline(orderId: string, includeInternal: boolean) {
  const db = await getDb();
  const [events, messages, pays, docs] = await Promise.all([
    db.select().from(orderEvents).where(includeInternal ? eq(orderEvents.orderId, orderId) : and(eq(orderEvents.orderId, orderId), eq(orderEvents.isInternal, false))).orderBy(desc(orderEvents.createdAt)),
    db.select().from(orderMessages).where(eq(orderMessages.orderId, orderId)).orderBy(asc(orderMessages.createdAt)),
    db.select().from(payments).where(eq(payments.orderId, orderId)).orderBy(desc(payments.createdAt)),
    db.select({ id: files.id, filename: files.filename, contentType: files.contentType, size: files.size, purpose: files.purpose, createdAt: files.createdAt })
      .from(files).where(eq(files.orderId, orderId)).orderBy(asc(files.createdAt)),
  ]);
  return { events, messages, payments: pays, files: docs };
}

/** Amount the customer currently owes for the next step (deposit first, then balance). */
export function amountDue(order: Pick<Order, "quotedTotal" | "depositPercent" | "amountPaid">) {
  if (order.quotedTotal == null) return { kind: null, amount: 0 } as const;
  const deposit = Math.round((order.quotedTotal * order.depositPercent) / 100);
  if (order.amountPaid < deposit) return { kind: "deposit", amount: deposit - order.amountPaid } as const;
  if (order.amountPaid < order.quotedTotal) return { kind: "balance", amount: order.quotedTotal - order.amountPaid } as const;
  return { kind: null, amount: 0 } as const;
}

export async function orderCounts() {
  const db = await getDb();
  return db.select({ statusKey: orders.statusKey, count: sql<number>`count(*)` }).from(orders).groupBy(orders.statusKey);
}

const RESERVED = "Fabric reserved from inventory";

/** Deducts the order's fabric from stock once, the first time the order is confirmed. */
export async function reserveFabric(orderId: string) {
  const db = await getDb();
  const order = await db.query.orders.findFirst({ where: eq(orders.id, orderId) });
  const fabricId = order?.design.fabric?.id;
  if (!order || !fabricId) return;
  const done = await db.query.orderEvents.findFirst({ where: and(eq(orderEvents.orderId, orderId), eq(orderEvents.kind, "system"), eq(orderEvents.message, RESERVED)) });
  if (done) return;
  const meters = Number(order.estimate.lines.find((l) => l.key === "fabric")?.detail?.replace(/[^0-9.]/g, "") || 0);
  if (!meters) return;
  await db.update(schema.fabrics).set({ stockMeters: sql`max(0, ${schema.fabrics.stockMeters} - ${meters})`, updatedAt: new Date() }).where(eq(schema.fabrics.id, fabricId));
  await addEvent(orderId, { kind: "system", message: RESERVED, isInternal: true });
}
