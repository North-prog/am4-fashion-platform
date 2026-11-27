import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staffPage } from "@/server/admin/guard";
import { getOrderAdmin } from "@/server/services/admin";
import { amountDue, listStatuses, orderTimeline } from "@/server/services/orders";
import { adminMessage, adminNote, adminRecordPayment, adminReject, adminReviewPayment, adminSendQuote, adminSetStatus, adminShip } from "@/server/admin/order-actions";
import { formatMoney, formatNumber, tr } from "@/lib/i18n-utils";
import { fromCanonical, unitLabel } from "@/lib/units";
import { ActionForm, Input, Select, Submit, TextArea } from "@/components/forms/action-form";
import { formatDate, Panel, StatusBadge } from "@/components/account/ui";
import { GarmentPreview, slotsFromSelections } from "@/components/studio/garment-preview";

export default async function AdminOrderPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  await staffPage();
  const data = await getOrderAdmin(id);
  if (!data) notFound();
  const { order, customer } = data;
  const t = await getTranslations("admin.order");
  const [statuses, tl] = await Promise.all([listStatuses(true), orderTimeline(order.id, true)]);
  const status = statuses.find((s) => s.key === order.statusKey);
  const money = (n: number) => formatMoney(n, order.currency, locale);
  const due = amountDue(order);
  const d = order.design;
  const hidden = <input type="hidden" name="orderId" value={order.id} />;
  const statusLabel = (k: string | null) => tr(statuses.find((s) => s.key === k)?.label, locale) || k || "";

  return (
    <div className="space-y-6">
      <Link href="/admin/orders" className="link-underline text-sm">← {t("back")}</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-4xl" dir="ltr">{order.number}</h1>
          <p className="text-sm text-muted">{tr(d.modelName, locale)} · {formatDate(order.createdAt, locale, true)}{order.rush ? ` · ${t("rush")}` : ""}</p>
        </div>
        <StatusBadge label={tr(status?.label, locale) || order.statusKey} phase={status?.phase} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <div className="grid gap-6 md:grid-cols-2">
            <Panel title={t("customer")}>
              {customer && <>
                <p><Link href={`/admin/customers/${customer.id}`} className="link-underline">{customer.name}</Link></p>
                <p className="text-sm" dir="ltr"><a href={`mailto:${customer.email}`} className="link-underline">{customer.email}</a></p>
                {customer.phone && <p className="text-sm" dir="ltr">{customer.phone}</p>}
                {customer.country && <p className="text-sm text-muted">{customer.country}</p>}
              </>}
              {order.shippingAddress && (
                <address className="mt-4 border-t border-line pt-4 text-sm not-italic" dir="auto">
                  {[order.shippingAddress.name, order.shippingAddress.line1, order.shippingAddress.line2, [order.shippingAddress.postalCode, order.shippingAddress.city].filter(Boolean).join(" "), order.shippingAddress.region, order.shippingAddress.country, order.shippingAddress.phone].filter(Boolean).map((l, i) => <span key={i} className="block">{l}</span>)}
                </address>
              )}
            </Panel>
            <Panel title={t("design")}>
              <div className="flex gap-4">
                <GarmentPreview silhouette={d.silhouette} slots={slotsFromSelections(d.selections)} color={d.color?.hex} pattern={d.fabric?.pattern} className="h-48 w-24 shrink-0" />
                <dl className="space-y-1 text-sm">
                  {d.fabric && <div><dt className="inline text-muted">{t("fabric")}: </dt><dd className="inline">{tr(d.fabric.name, locale)}</dd></div>}
                  {d.color && <div><dt className="inline text-muted">{t("color")}: </dt><dd className="inline">{tr(d.color.name, locale)} <span dir="ltr">{d.color.hex}</span></dd></div>}
                  {d.selections.map((s) => <div key={s.groupKey}><dt className="inline text-muted">{tr(s.groupName, locale)}: </dt><dd className="inline">{tr(s.optionName, locale)}</dd></div>)}
                </dl>
              </div>
              {order.customerNote && <p className="mt-4 whitespace-pre-line border-t border-line pt-4 text-sm" dir="auto">{order.customerNote}</p>}
            </Panel>
          </div>

          <Panel title={t("measurements")}>
            {order.measurements ? (
              <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm md:grid-cols-3">
                {Object.entries(order.measurements.values).map(([k, v]) => {
                  const kind = k === "weight" ? "weight" : "length";
                  return <div key={k} className="flex justify-between gap-2"><dt className="text-muted">{tr(order.measurements!.labels[k], locale) || k}</dt><dd dir="ltr">{formatNumber(fromCanonical(v, kind, "metric"), locale)} {unitLabel(kind, "metric")}</dd></div>;
                })}
              </dl>
            ) : <p className="text-sm text-muted">{t("appointment")}</p>}
          </Panel>

          <Panel title={t("price")}>
            <dl className="divide-y divide-line text-sm">
              {order.estimate.lines.map((l, i) => <div key={i} className="flex justify-between py-1"><dt>{tr(l.label, locale)}{l.detail ? ` · ${l.detail}` : ""}</dt><dd>{money(l.amount)}</dd></div>)}
              {order.estimate.discount > 0 && <div className="flex justify-between py-1"><dt>{t("discount")} <span dir="ltr">{order.discountCode}</span></dt><dd>−{money(order.estimate.discount)}</dd></div>}
              <div className="flex justify-between py-1"><dt>{t("shipping")}</dt><dd>{money(order.estimate.shipping)}</dd></div>
              <div className="flex justify-between py-2 font-semibold"><dt>{t("estimate")}</dt><dd>{money(order.estimate.total)}</dd></div>
              <div className="flex justify-between py-1"><dt>{t("estimatedWeeks")}</dt><dd>{order.estimate.weeks}</dd></div>
              {order.quotedTotal != null && <div className="flex justify-between py-2 font-semibold"><dt>{t("quoted")}</dt><dd>{money(order.quotedTotal)}</dd></div>}
              <div className="flex justify-between py-1"><dt>{t("paid")}</dt><dd>{money(order.amountPaid)}</dd></div>
              {due.kind && <div className="flex justify-between py-1"><dt>{t(`due_${due.kind}`)}</dt><dd>{money(due.amount)}</dd></div>}
            </dl>
          </Panel>

          <Panel title={t("messages")}>
            <ul className="mb-4 space-y-3">
              {tl.messages.map((m) => (
                <li key={m.id} className={`max-w-[85%] p-3 text-sm ${m.fromStaff ? "ms-auto bg-surface" : "border border-line"}`}>
                  <p className="mb-1 text-xs text-muted">{m.fromStaff ? t("staff") : customer?.name} · {formatDate(m.createdAt, locale, true)}</p>
                  <p className="whitespace-pre-line" dir="auto">{m.body}</p>
                </li>
              ))}
            </ul>
            <ActionForm action={adminMessage} reset className="flex flex-col gap-3">
              {hidden}
              <TextArea name="body" label={t("messageCustomer")} rows={3} maxLength={4000} dir="auto" />
              <Input name="files" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" />
              <Submit>{t("send")}</Submit>
            </ActionForm>
          </Panel>

          {tl.files.length > 0 && (
            <Panel title={t("files")}>
              <ul className="grid gap-2 text-sm sm:grid-cols-2">{tl.files.map((f) => <li key={f.id}><a href={`/api/files/${f.id}`} target="_blank" rel="noopener" className="link-underline">{f.filename}</a> <span className="text-muted">· {t(`purpose_${f.purpose}`)}</span></li>)}</ul>
            </Panel>
          )}

          <Panel title={t("history")}>
            <ol className="space-y-2 text-sm">
              {tl.events.map((e) => (
                <li key={e.id} className={`flex flex-col gap-1 border-s ps-3 sm:flex-row sm:justify-between ${e.isInternal ? "border-accent" : "border-line"}`}>
                  <span>{e.kind === "status" ? statusLabel(e.statusKey) : t(`event_${e.kind}`)}{e.isInternal && <span className="ms-2 text-xs text-accent">{t("internal")}</span>}{e.message && <span className="text-muted"> · {e.message}</span>}</span>
                  <time className="shrink-0 text-muted">{formatDate(e.createdAt, locale, true)}</time>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title={t("changeStatus")}>
            <ActionForm key={order.statusKey} action={adminSetStatus} successText={t("saved")} className="flex flex-col gap-3">
              {hidden}
              <Select name="statusKey" defaultValue={order.statusKey} options={statuses.filter((s) => s.isActive).map((s) => ({ value: s.key, label: tr(s.label, locale) }))} />
              <TextArea name="message" label={t("statusMessage")} rows={2} maxLength={1000} hint={t("statusMessageHint")} />
              <Submit>{t("update")}</Submit>
            </ActionForm>
          </Panel>

          {order.amountPaid === 0 && !status?.isTerminal && (
            <Panel title={order.quotedTotal != null ? t("reviseQuote") : t("sendQuote")}>
              <ActionForm action={adminSendQuote} successText={t("quoteSent")} className="flex flex-col gap-3">
                {hidden}
                <Input name="quotedTotal" label={t("quotedTotal", { currency: order.currency })} inputMode="decimal" dir="ltr" defaultValue={((order.quotedTotal ?? order.estimate.total) / 100).toFixed(2)} />
                <Input name="depositPercent" label={t("depositPercent")} inputMode="numeric" dir="ltr" defaultValue={String(order.depositPercent)} />
                <Input name="estimatedWeeks" label={t("weeks")} inputMode="numeric" dir="ltr" defaultValue={String(order.estimatedWeeks ?? order.estimate.weeks)} />
                <Input name="dueDate" type="date" label={t("dueDate")} defaultValue={order.dueDate ?? ""} />
                <TextArea name="quoteNote" label={t("quoteNote")} rows={3} defaultValue={order.quoteNote ?? ""} maxLength={3000} dir="auto" />
                <Submit>{t("sendQuoteButton")}</Submit>
              </ActionForm>
            </Panel>
          )}

          {tl.payments.length > 0 && (
            <Panel title={t("payments")}>
              <ul className="space-y-4 text-sm">
                {tl.payments.map((p) => (
                  <li key={p.id} className="border-b border-line pb-3">
                    <p className="flex justify-between gap-2"><span>{t(`payKind_${p.kind}`)} · {money(p.amount)}</span><span className={p.status === "pending" ? "text-accent" : "text-muted"}>{t(`payStatus_${p.status}`)}</span></p>
                    {p.reference && <p className="text-muted" dir="auto">{p.reference}</p>}
                    {p.proofFileId && <a href={`/api/files/${p.proofFileId}`} target="_blank" rel="noopener" className="link-underline">{t("proof")}</a>}
                    {p.status === "pending" && (
                      <div className="mt-2 flex gap-2">
                        <ActionForm action={adminReviewPayment} className="contents">{hidden}<input type="hidden" name="paymentId" value={p.id} /><input type="hidden" name="decision" value="confirm" /><Submit className="btn btn-solid min-h-9 px-4">{t("confirm")}</Submit></ActionForm>
                        <ActionForm action={adminReviewPayment} className="contents">{hidden}<input type="hidden" name="paymentId" value={p.id} /><input type="hidden" name="decision" value="reject" /><Submit className="btn btn-outline min-h-9 px-4">{t("rejectPayment")}</Submit></ActionForm>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {order.quotedTotal != null && (
            <Panel title={t("recordPayment")}>
              <ActionForm action={adminRecordPayment} successText={t("saved")} reset className="flex flex-col gap-3">
                {hidden}
                <Input name="amount" label={t("amount", { currency: order.currency })} inputMode="decimal" dir="ltr" defaultValue={due.amount ? (due.amount / 100).toFixed(2) : ""} />
                <Input name="reference" label={t("reference")} maxLength={200} />
                <Select name="kind" options={[{ value: "payment", label: t("payment") }, { value: "refund", label: t("refund") }]} />
                <Submit>{t("record")}</Submit>
              </ActionForm>
            </Panel>
          )}

          <Panel title={t("shipTitle")}>
            <ActionForm action={adminShip} successText={t("saved")} className="flex flex-col gap-3">
              {hidden}
              <Input name="trackingCarrier" label={t("carrier")} defaultValue={order.trackingCarrier ?? ""} maxLength={80} />
              <Input name="trackingNumber" label={t("trackingNumber")} defaultValue={order.trackingNumber ?? ""} maxLength={120} dir="ltr" />
              <Submit>{t("markShipped")}</Submit>
            </ActionForm>
          </Panel>

          <Panel title={t("internalNote")}>
            <ActionForm action={adminNote} reset className="flex flex-col gap-3">
              {hidden}
              <TextArea name="note" rows={3} maxLength={2000} hint={t("internalHint")} />
              <Submit className="btn btn-outline self-start">{t("addNote")}</Submit>
            </ActionForm>
          </Panel>

          {!status?.isTerminal && (
            <Panel title={t("rejectTitle")}>
              <ActionForm action={adminReject} className="flex flex-col gap-3">
                {hidden}
                <TextArea name="reason" label={t("rejectReason")} rows={2} maxLength={1000} />
                <Submit className="btn btn-outline self-start">{t("reject")}</Submit>
              </ActionForm>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
