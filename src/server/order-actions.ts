"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { guarded, limit, obj, str, ActionError, type ActionState } from "@/server/action-utils";
import { messageSchema, paymentSchema, reviewSchema } from "@/server/validation/account";
import { addEvent, amountDue, getOrderForUser, setOrderStatus } from "@/server/services/orders";
import { filesFrom, storeUploads } from "@/server/services/files";
import { notifyStaff } from "@/server/services/notify";
import { getManualPaymentConfig } from "@/server/providers/payments";

/** Statuses from which a customer may still cancel (nothing has been cut yet). */
const CANCELLABLE = new Set(["submitted", "under_review", "waiting_measurements", "quotation_sent", "awaiting_payment"]);
const loc = (fd: FormData) => (str(fd, "locale") === "fa" ? "fa" : "en");
const refresh = (id: string) => { revalidatePath(`/[locale]/account/orders/${id}`, "page"); revalidatePath("/[locale]/account", "layout"); };

async function ownOrder(fd: FormData) {
  const user = await requireUser();
  const orderId = str(fd, "orderId");
  const order = orderId ? await getOrderForUser(orderId, user.id) : undefined;
  if (!order) throw new ActionError("not_found");
  return { user, order };
}

export async function acceptQuote(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const { user, order } = await ownOrder(fd);
    if (order.statusKey !== "quotation_sent" || order.quotedTotal == null) throw new ActionError("invalid_state");
    await setOrderStatus(order, "awaiting_payment", { actorId: user.id, message: "Customer accepted the quotation.", locale: loc(fd) });
    await notifyStaff(`Quotation accepted: ${order.number}`, `${user.name} accepted the quotation for ${order.number}.`);
    refresh(order.id);
    return { status: "success" };
  });
}

export async function cancelOrder(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const { user, order } = await ownOrder(fd);
    if (!CANCELLABLE.has(order.statusKey) || order.amountPaid > 0) throw new ActionError("invalid_state");
    const reason = (str(fd, "reason") ?? "").trim().slice(0, 500);
    await setOrderStatus(order, "cancelled", { actorId: user.id, message: reason ? `Cancelled by customer: ${reason}` : "Cancelled by customer.", locale: loc(fd) });
    await notifyStaff(`Order cancelled: ${order.number}`, `${user.name} cancelled ${order.number}. ${reason}`);
    refresh(order.id);
    return { status: "success" };
  });
}

/** Records a manual payment (bank transfer etc.) as pending until staff confirm it. */
export async function submitPayment(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await limit("payment", 10, 3600);
    const { user, order } = await ownOrder(fd);
    const data = paymentSchema.parse(obj(fd));
    const cfg = await getManualPaymentConfig();
    if (!cfg.enabled) throw new ActionError("payments_disabled");
    const due = amountDue(order);
    if (!due.kind || !["awaiting_payment", "confirmed", "cutting", "in_production", "fitting", "quality_check", "ready"].includes(order.statusKey)) throw new ActionError("invalid_state");
    const db = await getDb();
    const pending = await db.query.payments.findFirst({ where: and(eq(schema.payments.orderId, order.id), eq(schema.payments.status, "pending")) });
    if (pending) throw new ActionError("payment_pending");
    const proofs = filesFrom(fd, "proof").slice(0, 1);
    const [proofFileId] = proofs.length ? await storeUploads(proofs, { ownerId: user.id, orderId: order.id, purpose: "payment_proof" }) : [];
    await db.insert(schema.payments).values({
      id: crypto.randomUUID(), orderId: order.id, provider: "manual", kind: due.kind, amount: due.amount, currency: order.currency,
      status: "pending", reference: data.reference, proofFileId: proofFileId ?? null,
    });
    await addEvent(order.id, { kind: "payment", actorId: user.id, message: `Payment reference submitted (${due.kind}): ${data.reference}` });
    await notifyStaff(`Payment to confirm: ${order.number}`, `${user.name} reported a ${due.kind} payment of ${(due.amount / 100).toFixed(2)} ${order.currency}. Reference: ${data.reference}`);
    refresh(order.id);
    return { status: "success" };
  });
}

export async function sendOrderMessage(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    await limit("message", 30, 3600);
    const { user, order } = await ownOrder(fd);
    const data = messageSchema.parse(obj(fd));
    const db = await getDb();
    const uploads = filesFrom(fd, "files");
    if (uploads.length) await storeUploads(uploads, { ownerId: user.id, orderId: order.id, purpose: "reference" });
    await db.insert(schema.orderMessages).values({ id: crypto.randomUUID(), orderId: order.id, authorId: user.id, fromStaff: false, body: data.body });
    await notifyStaff(`Message on ${order.number}`, `${user.name}: ${data.body}`);
    refresh(order.id);
    return { status: "success" };
  });
}

export async function submitReview(_p: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(async () => {
    const user = await requireUser();
    const data = reviewSchema.parse(obj(fd));
    const order = await getOrderForUser(data.orderId, user.id);
    if (!order) throw new ActionError("not_found");
    if (!["delivered", "completed"].includes(order.statusKey)) throw new ActionError("invalid_state");
    const db = await getDb();
    const existing = await db.query.reviews.findFirst({ where: and(eq(schema.reviews.orderId, order.id), eq(schema.reviews.userId, user.id)) });
    if (existing) throw new ActionError("already_reviewed");
    await db.insert(schema.reviews).values({
      id: crypto.randomUUID(), userId: user.id, orderId: order.id, modelId: order.modelId, rating: data.rating,
      title: data.title ?? null, body: data.body, locale: loc(fd), status: "pending",
    });
    await notifyStaff(`New review to moderate (${data.rating}/5)`, `${user.name} reviewed ${order.number}: ${data.body}`);
    refresh(order.id);
    return { status: "success" };
  });
}
