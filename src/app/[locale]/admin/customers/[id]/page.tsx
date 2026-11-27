import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staffPage } from "@/server/admin/guard";
import { isAdmin } from "@/server/auth/session";
import { getCustomerAdmin } from "@/server/services/admin";
import { listMeasurementFields } from "@/server/services/studio";
import { listStatuses } from "@/server/services/orders";
import { updateCustomer, verifyMeasurements } from "@/server/admin/config-actions";
import { ROLES } from "@/server/db/schema";
import { formatMoney, formatNumber, tr } from "@/lib/i18n-utils";
import { fromCanonical, unitLabel } from "@/lib/units";
import { ActionForm, Checkbox, Select, Submit, TextArea } from "@/components/forms/action-form";
import { formatDate, Panel, StatusBadge } from "@/components/account/ui";

export default async function AdminCustomer({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const me = await staffPage();
  const data = await getCustomerAdmin(id);
  if (!data) notFound();
  const { user, orders, profiles } = data;
  const t = await getTranslations("admin.customers");
  const troles = await getTranslations("admin.roles");
  const [fields, statuses] = await Promise.all([listMeasurementFields(true), listStatuses(true)]);
  const st = (k: string) => statuses.find((s) => s.key === k);
  return (
    <div className="space-y-6">
      <Link href="/admin/customers" className="link-underline text-sm">← {t("title")}</Link>
      <div>
        <h1 className="display text-4xl">{user.name}</h1>
        <p className="text-sm text-muted"><span dir="ltr">{user.email}</span>{user.phone ? <> · <span dir="ltr">{user.phone}</span></> : null}{user.country ? ` · ${user.country}` : ""}</p>
        <p className="text-xs text-muted">{t("joinedOn", { date: formatDate(user.createdAt, locale) })}{user.lastLoginAt ? ` · ${t("lastLogin", { date: formatDate(user.lastLoginAt, locale) })}` : ""}</p>
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel title={t("orders")}>
            {orders.length === 0 ? <p className="text-sm text-muted">{t("noOrders")}</p> : (
              <ul className="divide-y divide-line text-sm">
                {orders.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                    <Link href={`/admin/orders/${o.id}`} className="link-underline" dir="ltr">{o.number}</Link>
                    <span>{tr(o.design.modelName, locale)}</span>
                    <span>{formatMoney(o.quotedTotal ?? o.estimate.total, o.currency, locale)}</span>
                    <StatusBadge label={tr(st(o.statusKey)?.label, locale) || o.statusKey} phase={st(o.statusKey)?.phase} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title={t("measurements")}>
            {profiles.length === 0 ? <p className="text-sm text-muted">{t("noMeasurements")}</p> : profiles.map((p) => (
              <div key={p.id} className="mb-6 border-b border-line pb-6 last:mb-0 last:border-0 last:pb-0">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-medium">{p.name} <span className="text-xs text-muted">· {formatDate(p.updatedAt, locale)}</span></p>
                  <ActionForm action={verifyMeasurements} className="flex items-center gap-3">
                    <input type="hidden" name="id" value={p.id} /><input type="hidden" name="verify" value={p.verifiedAt ? "false" : "true"} />
                    <span className={`text-xs ${p.verifiedAt ? "text-accent" : "text-muted"}`}>{p.verifiedAt ? t("verified") : t("unverified")}</span>
                    <Submit className="btn btn-outline min-h-9 px-4">{p.verifiedAt ? t("unverify") : t("verify")}</Submit>
                  </ActionForm>
                </div>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm md:grid-cols-3">
                  {fields.filter((f) => p.values[f.key] != null).map((f) => (
                    <div key={f.key} className="flex justify-between gap-2"><dt className="text-muted">{tr(f.label, locale)}</dt><dd dir="ltr">{formatNumber(fromCanonical(p.values[f.key], f.kind, p.unitSystem), locale)} {unitLabel(f.kind, p.unitSystem)}</dd></div>
                  ))}
                </dl>
                {p.notes && <p className="mt-2 text-sm text-muted" dir="auto">{p.notes}</p>}
              </div>
            ))}
          </Panel>
        </div>
        <Panel title={t("account")}>
          <ActionForm action={updateCustomer} successText={t("saved")} className="flex flex-col gap-4">
            <input type="hidden" name="id" value={user.id} />
            {isAdmin(me) && (
              <>
                <Select name="role" label={t("role")} defaultValue={user.role} disabled={user.id === me.id}
                  options={ROLES.filter((r) => me.role === "super_admin" || r !== "super_admin" || user.role === "super_admin").map((r) => ({ value: r, label: troles(r) }))} />
                {user.id === me.id && <input type="hidden" name="role" value={user.role} />}
                <Checkbox name="isActive" label={t("active")} defaultChecked={user.isActive} />
              </>
            )}
            <TextArea name="staffNotes" label={t("staffNotes")} defaultValue={user.staffNotes ?? ""} rows={5} maxLength={3000} hint={t("staffNotesHint")} />
            <Submit>{t("save")}</Submit>
          </ActionForm>
        </Panel>
      </div>
    </div>
  );
}
