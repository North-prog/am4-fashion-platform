import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staffPage } from "@/server/admin/guard";
import { listOrdersAdmin } from "@/server/services/admin";
import { listStatuses } from "@/server/services/orders";
import { formatMoney, tr } from "@/lib/i18n-utils";
import { formatDate, StatusBadge } from "@/components/account/ui";

export default async function AdminOrders({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const { locale } = await params;
  await staffPage();
  const sp = await searchParams;
  const t = await getTranslations("admin.orders");
  const page = Math.max(1, Number(sp.page) || 1);
  const [rows, statuses] = await Promise.all([listOrdersAdmin({ status: sp.status, q: sp.q?.slice(0, 100), limit: 51, offset: (page - 1) * 50 }), listStatuses(true)]);
  const st = (k: string) => statuses.find((x) => x.key === k);
  return (
    <div className="space-y-6">
      <h1 className="display text-4xl">{t("title")}</h1>
      <form className="flex flex-wrap gap-3" role="search">
        <input name="q" defaultValue={sp.q} placeholder={t("search")} className="field max-w-xs" aria-label={t("search")} />
        <select name="status" defaultValue={sp.status ?? ""} className="field max-w-xs" aria-label={t("status")}>
          <option value="">{t("allStatuses")}</option>
          {statuses.map((s) => <option key={s.key} value={s.key}>{tr(s.label, locale)}</option>)}
        </select>
        <button className="btn btn-outline min-h-10">{t("filter")}</button>
        <a href={`/api/admin/orders.csv${sp.status ? `?status=${encodeURIComponent(sp.status)}` : ""}`} className="btn btn-outline min-h-10">{t("export")}</a>
      </form>
      {rows.length === 0 ? <p className="text-muted">{t("empty")}</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-start text-xs text-muted"><tr className="border-b border-line">
              <th className="py-2 text-start">{t("number")}</th><th className="text-start">{t("customer")}</th><th className="text-start">{t("design")}</th>
              <th className="text-end">{t("amount")}</th><th className="text-end">{t("status")}</th><th className="text-end">{t("date")}</th>
            </tr></thead>
            <tbody className="divide-y divide-line">
              {rows.slice(0, 50).map(({ order: o, customer }) => (
                <tr key={o.id} className="hover:bg-surface">
                  <td className="py-3"><Link href={`/admin/orders/${o.id}`} className="link-underline font-medium" dir="ltr">{o.number}</Link>{o.rush && <span className="ms-2 text-xs text-accent">{t("rush")}</span>}</td>
                  <td><span className="block">{customer.name}</span><span className="text-xs text-muted" dir="ltr">{customer.email}</span></td>
                  <td>{tr(o.design.modelName, locale)}</td>
                  <td className="text-end">{formatMoney(o.quotedTotal ?? o.estimate.total, o.currency, locale)}{o.quotedTotal == null && <span className="block text-xs text-muted">{t("estimate")}</span>}</td>
                  <td className="text-end"><StatusBadge label={tr(st(o.statusKey)?.label, locale) || o.statusKey} phase={st(o.statusKey)?.phase} /></td>
                  <td className="text-end text-muted">{formatDate(o.createdAt, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex gap-4 text-sm">
        {page > 1 && <Link href={{ pathname: "/admin/orders", query: { ...sp, page: page - 1 } }} className="link-underline">← {t("prev")}</Link>}
        {rows.length > 50 && <Link href={{ pathname: "/admin/orders", query: { ...sp, page: page + 1 } }} className="link-underline">{t("next")} →</Link>}
      </div>
    </div>
  );
}
