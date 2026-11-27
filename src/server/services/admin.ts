import "server-only";
import { and, asc, desc, eq, gte, inArray, like, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";

const { orders, users, payments, contactMessages, reviews, fabrics, measurementProfiles, garmentModels } = schema;

export async function dashboardStats() {
  const db = await getDb();
  const since = new Date(Date.now() - 30 * 864e5);
  const [byStatus, pendingPayments, inbox, pendingReviews, lowStock, revenue30, customers, recent] = await Promise.all([
    db.select({ statusKey: orders.statusKey, n: sql<number>`count(*)` }).from(orders).groupBy(orders.statusKey),
    db.select({ n: sql<number>`count(*)` }).from(payments).where(eq(payments.status, "pending")),
    db.select({ n: sql<number>`count(*)` }).from(contactMessages).where(eq(contactMessages.status, "new")),
    db.select({ n: sql<number>`count(*)` }).from(reviews).where(eq(reviews.status, "pending")),
    db.select().from(fabrics).where(and(eq(fabrics.isActive, true), sql`${fabrics.stockMeters} <= ${fabrics.lowStockMeters}`)).orderBy(asc(fabrics.stockMeters)),
    db.select({ currency: payments.currency, total: sql<number>`sum(case when ${payments.kind} = 'refund' then -${payments.amount} else ${payments.amount} end)` })
      .from(payments).where(and(eq(payments.status, "confirmed"), gte(payments.createdAt, since))).groupBy(payments.currency),
    db.select({ n: sql<number>`count(*)` }).from(users).where(eq(users.role, "customer")),
    db.select({ id: orders.id, number: orders.number, statusKey: orders.statusKey, design: orders.design, createdAt: orders.createdAt, estimate: orders.estimate, quotedTotal: orders.quotedTotal, currency: orders.currency, customer: users.name })
      .from(orders).innerJoin(users, eq(users.id, orders.userId)).orderBy(desc(orders.createdAt)).limit(8),
  ]);
  return {
    byStatus: Object.fromEntries(byStatus.map((r) => [r.statusKey, Number(r.n)])) as Record<string, number>,
    pendingPayments: Number(pendingPayments[0]?.n ?? 0), newMessages: Number(inbox[0]?.n ?? 0), pendingReviews: Number(pendingReviews[0]?.n ?? 0),
    lowStock, revenue30, customers: Number(customers[0]?.n ?? 0), recent,
  };
}

export async function listOrdersAdmin(opts: { status?: string; q?: string; limit?: number; offset?: number }) {
  const db = await getDb();
  const conds = [];
  if (opts.status) conds.push(eq(orders.statusKey, opts.status));
  if (opts.q) {
    const q = `%${opts.q.replace(/[%_]/g, "")}%`;
    conds.push(or(like(orders.number, q), like(users.email, q), like(users.name, q)));
  }
  return db.select({ order: orders, customer: { id: users.id, name: users.name, email: users.email } })
    .from(orders).innerJoin(users, eq(users.id, orders.userId)).where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(orders.createdAt)).limit(opts.limit ?? 50).offset(opts.offset ?? 0);
}

export async function getOrderAdmin(id: string) {
  const db = await getDb();
  const order = await db.query.orders.findFirst({ where: eq(orders.id, id) });
  if (!order) return null;
  const customer = await db.query.users.findFirst({ where: eq(users.id, order.userId), columns: { passwordHash: false } });
  return { order, customer };
}

export async function listCustomers(q?: string, limit = 100) {
  const db = await getDb();
  const pattern = q ? `%${q.replace(/[%_]/g, "")}%` : undefined;
  return db.select({
    id: users.id, name: users.name, email: users.email, role: users.role, isActive: users.isActive, country: users.country, createdAt: users.createdAt, lastLoginAt: users.lastLoginAt,
    orderCount: sql<number>`(select count(*) from orders o where o.user_id = ${users.id})`,
  }).from(users).where(pattern ? or(like(users.email, pattern), like(users.name, pattern)) : undefined).orderBy(desc(users.createdAt)).limit(limit);
}

export async function getCustomerAdmin(id: string) {
  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(users.id, id), columns: { passwordHash: false } });
  if (!user) return null;
  const [userOrders, profiles] = await Promise.all([
    db.select().from(orders).where(eq(orders.userId, id)).orderBy(desc(orders.createdAt)),
    db.select().from(measurementProfiles).where(eq(measurementProfiles.userId, id)).orderBy(desc(measurementProfiles.updatedAt)),
  ]);
  return { user, orders: userOrders, profiles };
}

/** Sales and order reports over the last `months` months, grouped by calendar month (UTC). */
export async function reports(months = 12) {
  const db = await getDb();
  const since = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - (months - 1), 1));
  const month = (col: typeof orders.createdAt | typeof payments.createdAt) => sql<string>`strftime('%Y-%m', ${col}, 'unixepoch')`;
  const [ordersByMonth, salesByMonth, byStatus, topModels, totals] = await Promise.all([
    db.select({ month: month(orders.createdAt), n: sql<number>`count(*)`, quoted: sql<number>`coalesce(sum(${orders.quotedTotal}), 0)` })
      .from(orders).where(gte(orders.createdAt, since)).groupBy(month(orders.createdAt)).orderBy(month(orders.createdAt)),
    db.select({ month: month(payments.createdAt), currency: payments.currency, total: sql<number>`sum(case when ${payments.kind} = 'refund' then -${payments.amount} else ${payments.amount} end)` })
      .from(payments).where(and(eq(payments.status, "confirmed"), gte(payments.createdAt, since))).groupBy(month(payments.createdAt), payments.currency).orderBy(month(payments.createdAt)),
    db.select({ statusKey: orders.statusKey, n: sql<number>`count(*)` }).from(orders).groupBy(orders.statusKey),
    db.select({ modelId: orders.modelId, name: garmentModels.name, n: sql<number>`count(*)`, value: sql<number>`coalesce(sum(coalesce(${orders.quotedTotal}, 0)), 0)` })
      .from(orders).leftJoin(garmentModels, eq(garmentModels.id, orders.modelId)).groupBy(orders.modelId).orderBy(desc(sql`count(*)`)).limit(10),
    db.select({ n: sql<number>`count(*)`, quoted: sql<number>`coalesce(sum(${orders.quotedTotal}), 0)`, quotedN: sql<number>`count(${orders.quotedTotal})`, paid: sql<number>`coalesce(sum(${orders.amountPaid}), 0)` }).from(orders),
  ]);
  return { ordersByMonth, salesByMonth, byStatus, topModels, totals: totals[0] };
}

export async function listInbox(status?: string) {
  const db = await getDb();
  return db.select().from(contactMessages).where(status ? eq(contactMessages.status, status as "new") : inArray(contactMessages.status, ["new", "read", "replied"])).orderBy(desc(contactMessages.createdAt)).limit(200);
}

export async function listReviewsAdmin() {
  const db = await getDb();
  return db.select({ review: reviews, author: users.name, email: users.email, model: garmentModels.name })
    .from(reviews).innerJoin(users, eq(users.id, reviews.userId)).leftJoin(garmentModels, eq(garmentModels.id, reviews.modelId))
    .orderBy(asc(sql`case ${reviews.status} when 'pending' then 0 else 1 end`), desc(reviews.createdAt)).limit(200);
}
