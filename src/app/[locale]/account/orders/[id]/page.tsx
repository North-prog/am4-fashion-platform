import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/server/auth/session";
import { amountDue, getOrderForUser, listStatuses, orderTimeline } from "@/server/services/orders";
import { getManualPaymentConfig } from "@/server/providers/payments";
import { getDb, schema } from "@/server/db";
import { and, eq } from "drizzle-orm";
import { acceptQuote, cancelOrder, sendOrderMessage, submitPayment, submitReview } from "@/server/order-actions";
import { formatMoney, formatNumber, tr } from "@/lib/i18n-utils";
import { fromCanonical, unitLabel } from "@/lib/units";
import { ActionForm, Input, Select, Submit, TextArea } from "@/components/forms/action-form";
import { formatDate, Notice, Panel, StatusBadge } from "@/components/account/ui";
import { GarmentPreview, slotsFromSelections } from "@/components/studio/garment-preview";
import { OrderProgress } from "@/components/account/order-progress";

const CANCELLABLE = ["submitted", "under_review", "waiting_measurements", "quotation_sent", "awaiting_payment"];
const PAYABLE = ["awaiting_payment", "confirmed", "cutting", "in_production", "fitting", "quality_check", "ready"];

export default async function OrderPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const user = await requireUser();
  const order = await getOrderForUser(id, user.id);
  if (!order) notFound();
  const t = await getTranslations("account.order");
  const [statuses, timeline, payCfg] = await Promise.all([listStatuses(true), orderTimeline(order.id, false), getManualPaymentConfig()]);
  const db = await getDb();
  const review = await db.query.reviews.findFirst({ where: and(eq(schema.reviews.orderId, order.id), eq(schema.reviews.userId, user.id)) });
  const status = statuses.find((s) => s.key === order.statusKey);
  const money = (n: number) => formatMoney(n, order.currency, locale);
  const due = amountDue(order);
  const pendingPayment = timeline.payments.find((p) => p.status === "pending");
  const d = order.design;
  const statusLabel = (k: string | null) => tr(statuses.find((s) => s.key === k)?.label, locale) || k || "";

  return (
    <div className="space-y-10">
      <div>
        <Link href="/account/orders" className="link-underline mb-6 inline-block text-sm">← {t("back")}</Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2" dir="ltr">{order.number}</p>
            <h1 className="display text-4xl md:text-5xl">{tr(d.modelName, locale)}</h1>
            <p className="mt-2 text-sm text-muted">{t("placed", { date: formatDate(order.createdAt, locale) })}</p>
          </div>
          <StatusBadge label={tr(status?.label, locale) || order.statusKey} phase={status?.phase} />
        </div>
      </div>

      <OrderProgress statuses={statuses.filter((s) => s.isActive && !s.isTerminal && s.key !== "waiting_measurements").map((s) => ({ key: s.key, label: tr(s.label, locale) }))} current={order.statusKey} />

      {order.statusKey === "rejected" && <Notice tone="error">{t("rejected")}{order.rejectionReason ? ` ${order.rejectionReason}` : ""}</Notice>}
      {order.statusKey === "waiting_measurements" && (
        <Notice>{t("needMeasurements")} <Link href={{ pathname: "/booking", query: { type: "measurement" } }} className="link-underline">{t("bookMeasurement")}</Link></Notice>
      )}

      {order.statusKey === "quotation_sent" && order.quotedTotal != null && (
        <Panel title={t("quoteTitle")} className="border-accent">
          <p className="display text-4xl">{money(order.quotedTotal)}</p>
          <p className="mt-2 text-sm text-muted">{t("quoteDeposit", { percent: order.depositPercent, amount: money(Math.round(order.quotedTotal * order.depositPercent / 100)) })}</p>
          {order.estimatedWeeks && <p className="mt-1 text-sm text-muted">{t("weeks", { weeks: order.estimatedWeeks })}</p>}
          {order.quoteNote && <p className="mt-4 whitespace-pre-line">{order.quoteNote}</p>}
          <div className="mt-6 flex flex-wrap gap-4">
            <ActionForm action={acceptQuote} className="contents"><input type="hidden" name="orderId" value={order.id} /><Submit>{t("acceptQuote")}</Submit></ActionForm>
          </div>
        </Panel>
      )}

      {due.kind && PAYABLE.includes(order.statusKey) && payCfg.enabled && (
        <Panel title={due.kind === "deposit" ? t("payDeposit") : t("payBalance")}>
          <p className="display text-3xl">{money(due.amount)}</p>
          {tr(payCfg.instructions, locale)
            ? <div className="mt-4 whitespace-pre-line border-s-2 border-accent bg-surface p-4 text-sm" dir="auto">{tr(payCfg.instructions, locale)}</div>
            : <p className="mt-4 text-sm text-muted">{t("payInstructionsMissing")}</p>}
          {pendingPayment ? <p className="mt-4 text-sm">{t("paymentPending", { ref: pendingPayment.reference ?? "" })}</p> : (
            <ActionForm action={submitPayment} successText={t("paymentSent")} className="mt-6 grid gap-5 md:grid-cols-2">
              <input type="hidden" name="orderId" value={order.id} />
              <Input name="reference" label={t("paymentReference")} hint={t("paymentReferenceHint")} required maxLength={200} dir="auto" />
              <Input name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" label={t("paymentProof")} hint={t("fileHint")} />
              <div className="md:col-span-2"><Submit>{t("sendPayment")}</Submit></div>
            </ActionForm>
          )}
          <p className="mt-4 text-xs text-muted">{t("onlinePaymentNote")}</p>
        </Panel>
      )}

      {(order.trackingNumber || order.trackingCarrier) && (
        <Panel title={t("tracking")}><p>{order.trackingCarrier} <span dir="ltr" className="font-medium">{order.trackingNumber}</span></p></Panel>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title={t("design")}>
          <div className="flex gap-6">
            <GarmentPreview silhouette={d.silhouette} slots={slotsFromSelections(d.selections)} color={d.color?.hex} pattern={d.fabric?.pattern} title={tr(d.modelName, locale)} className="h-56 w-28 shrink-0" />
            <dl className="space-y-2 text-sm">
              {d.fabric && <div><dt className="text-muted">{t("fabric")}</dt><dd>{tr(d.fabric.name, locale)} · {d.fabric.material}</dd></div>}
              {d.color && <div><dt className="text-muted">{t("color")}</dt><dd className="flex items-center gap-2"><span aria-hidden className="inline-block h-3 w-3 border border-line" style={{ background: d.color.hex }} />{tr(d.color.name, locale)}</dd></div>}
              {d.selections.map((s) => <div key={s.groupKey}><dt className="text-muted">{tr(s.groupName, locale)}</dt><dd>{tr(s.optionName, locale)}</dd></div>)}
              {order.rush && <div><dt className="text-muted">{t("rush")}</dt><dd>✓</dd></div>}
            </dl>
          </div>
          {order.customerNote && <p className="mt-4 whitespace-pre-line border-t border-line pt-4 text-sm">{order.customerNote}</p>}
        </Panel>
        <Panel title={t("measurements")}>
          {order.measurements ? (
            <>
              <p className="mb-3">{order.measurements.name}</p>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                {Object.entries(order.measurements.values).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2"><dt className="text-muted">{tr(order.measurements!.labels[k], locale) || k}</dt>
                    <dd dir="ltr">{formatNumber(fromCanonical(v, k === "weight" ? "weight" : "length", order.measurements!.unitSystem), locale)} {unitLabel(k === "weight" ? "weight" : "length", order.measurements!.unitSystem)}</dd></div>
                ))}
              </dl>
            </>
          ) : <p className="text-sm text-muted">{t("appointmentMeasurements")}</p>}
        </Panel>
      </div>

      <Panel title={t("price")}>
        <dl className="divide-y divide-line text-sm">
          {order.estimate.lines.map((l) => <div key={l.key} className="flex justify-between gap-4 py-2"><dt>{tr(l.label, locale)}{l.detail ? <span className="text-muted"> · {l.detail}</span> : null}</dt><dd>{money(l.amount)}</dd></div>)}
          {order.estimate.discount > 0 && <div className="flex justify-between gap-4 py-2"><dt>{t("discount")} {order.discountCode && <span dir="ltr">({order.discountCode})</span>}</dt><dd>−{money(order.estimate.discount)}</dd></div>}
          <div className="flex justify-between gap-4 py-2"><dt>{t("shipping")}</dt><dd>{money(order.estimate.shipping)}</dd></div>
          <div className="flex justify-between gap-4 py-3 font-medium"><dt>{t("estimateTotal")}</dt><dd>{money(order.estimate.total)}</dd></div>
          {order.quotedTotal != null && <div className="flex justify-between gap-4 py-3 text-base font-semibold"><dt>{t("quotedTotal")}</dt><dd>{money(order.quotedTotal)}</dd></div>}
          {order.amountPaid > 0 && <div className="flex justify-between gap-4 py-2"><dt>{t("paid")}</dt><dd>{money(order.amountPaid)}</dd></div>}
        </dl>
        <p className="mt-4 text-xs text-muted">{order.quotedTotal != null ? t("quoteBinding") : t("estimateNote")}</p>
      </Panel>

      {timeline.payments.length > 0 && (
        <Panel title={t("payments")}>
          <ul className="divide-y divide-line text-sm">
            {timeline.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-4 py-2">
                <span>{t(`payKind_${p.kind}`)} · <span dir="auto">{p.reference}</span></span>
                <span>{money(p.amount)} · {t(`payStatus_${p.status}`)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title={t("messages")}>
        {timeline.messages.length === 0 ? <p className="mb-6 text-sm text-muted">{t("noMessages")}</p> : (
          <ul className="mb-6 space-y-3">
            {timeline.messages.map((m) => (
              <li key={m.id} className={`max-w-[85%] p-4 text-sm ${m.fromStaff ? "bg-surface" : "ms-auto border border-line"}`}>
                <p className="mb-1 text-xs text-muted">{m.fromStaff ? t("atelier") : t("you")} · {formatDate(m.createdAt, locale, true)}</p>
                <p className="whitespace-pre-line" dir="auto">{m.body}</p>
              </li>
            ))}
          </ul>
        )}
        <ActionForm action={sendOrderMessage} reset className="flex flex-col gap-4">
          <input type="hidden" name="orderId" value={order.id} />
          <TextArea name="body" label={t("writeMessage")} rows={3} maxLength={4000} required dir="auto" />
          <Input name="files" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" label={t("attach")} hint={t("fileHint")} />
          <Submit>{t("send")}</Submit>
        </ActionForm>
      </Panel>

      {timeline.files.length > 0 && (
        <Panel title={t("files")}>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {timeline.files.map((f) => <li key={f.id}><a href={`/api/files/${f.id}`} target="_blank" rel="noopener" className="link-underline">{f.filename}</a> <span className="text-muted">· {Math.ceil(f.size / 1024)} KB</span></li>)}
          </ul>
        </Panel>
      )}

      {["delivered", "completed"].includes(order.statusKey) && (
        <Panel title={t("review")}>
          {review ? <p className="text-sm">{review.status === "approved" ? t("reviewPublished") : t("reviewPending")}</p> : (
            <ActionForm action={submitReview} successText={t("reviewThanks")} className="grid gap-5">
              <input type="hidden" name="orderId" value={order.id} />
              <Select name="rating" label={t("rating")} defaultValue="5" options={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: "★".repeat(n) }))} />
              <Input name="title" label={t("reviewTitle")} maxLength={120} />
              <TextArea name="body" label={t("reviewBody")} maxLength={3000} required />
              <Submit>{t("submitReview")}</Submit>
            </ActionForm>
          )}
        </Panel>
      )}

      <Panel title={t("history")}>
        <ol className="space-y-3 text-sm">
          {timeline.events.map((e) => (
            <li key={e.id} className="flex flex-col gap-1 border-s border-line ps-4 sm:flex-row sm:justify-between">
              <span>{e.kind === "status" ? statusLabel(e.statusKey) : t(`event_${e.kind}`)}{e.message ? <span className="text-muted"> · {e.message}</span> : null}</span>
              <time className="shrink-0 text-muted">{formatDate(e.createdAt, locale, true)}</time>
            </li>
          ))}
        </ol>
      </Panel>

      {CANCELLABLE.includes(order.statusKey) && order.amountPaid === 0 && (
        <details className="border border-line p-6">
          <summary className="cursor-pointer text-sm text-muted">{t("cancelTitle")}</summary>
          <ActionForm action={cancelOrder} className="mt-4 flex flex-col gap-4">
            <input type="hidden" name="orderId" value={order.id} />
            <TextArea name="reason" label={t("cancelReason")} rows={2} maxLength={500} />
            <Submit className="btn btn-outline self-start">{t("cancel")}</Submit>
          </ActionForm>
        </details>
      )}
    </div>
  );
}
