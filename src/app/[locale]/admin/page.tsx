import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staffPage } from "@/server/admin/guard";
import { dashboardStats } from "@/server/services/admin";
import { listStatuses } from "@/server/services/orders";
import { formatMoney, formatNumber, tr } from "@/lib/i18n-utils";
import { formatDate, Panel, StatusBadge } from "@/components/account/ui";

export default async function AdminDashboard({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await staffPage();
  const t = await getTranslations("admin.dashboard");
  const [s, statuses] = await Promise.all([dashboardStats(), listStatuses(true)]);
  const st = (k: string) => statuses.find((x) => x.key === k);
  const count = (keys: string[]) => keys.reduce((n, k) => n + (s.byStatus[k] ?? 0), 0);
  const kpis = [
    { label: t("newOrders"), value: count(["submitted", "under_review", "waiting_measurements"]), href: "/admin/orders?status=submitted" },
    { label: t("awaitingQuote"), value: count(["quotation_sent"]), href: "/admin/orders?status=quotation_sent" },
    { label: t("pendingPayments"), value: s.pendingPayments, href: "/admin/orders?status=awaiting_payment" },
    { label: t("inProduction"), value: count(statuses.filter((x) => x.phase === "production").map((x) => x.key)), href: "/admin/orders" },
    { label: t("newMessages"), value: s.newMessages, href: "/admin/inbox" },
    { label: t("customers"), value: s.customers, href: "/admin/customers" },
  ];
  return (
    <div className="space-y-8">
      <h1 className="display text-4xl">{t("title")}</h1>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <li key={k.label}><Link href={k.href} className="block border border-line p-4 hover:border-ink"><p className="display text-4xl">{formatNumber(k.value, locale)}</p><p className="mt-2 text-xs text-muted">{k.label}</p></Link></li>
        ))}
      </ul>
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title={t("recentOrders")} className="xl:col-span-2">
          {s.recent.length === 0 ? <p className="text-sm text-muted">{t("noOrders")}</p> : (
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                {s.recent.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2"><Link href={`/admin/orders/${o.id}`} className="link-underline" dir="ltr">{o.number}</Link></td>
                    <td className="py-2">{o.customer}</td>
                    <td className="hidden py-2 md:table-cell">{tr(o.design.modelName, locale)}</td>
                    <td className="py-2 text-end">{formatMoney(o.quotedTotal ?? o.estimate.total, o.currency, locale)}</td>
                    <td className="py-2 text-end"><StatusBadge label={tr(st(o.statusKey)?.label, locale) || o.statusKey} phase={st(o.statusKey)?.phase} /></td>
                    <td className="hidden py-2 text-end text-muted lg:table-cell">{formatDate(o.createdAt, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <div className="space-y-6">
          <Panel title={t("revenue30")}>
            {s.revenue30.length === 0 ? <p className="text-sm text-muted">{t("noRevenue")}</p> : s.revenue30.map((r) => <p key={r.currency} className="display text-3xl">{formatMoney(Number(r.total), r.currency, locale)}</p>)}
            <p className="mt-2 text-xs text-muted">{t("revenueNote")}</p>
          </Panel>
          <Panel title={t("lowStock")}>
            {s.lowStock.length === 0 ? <p className="text-sm text-muted">{t("stockOk")}</p> : (
              <ul className="space-y-1 text-sm">{s.lowStock.map((f) => <li key={f.id} className="flex justify-between gap-2"><Link href={`/admin/fabrics/${f.id}`} className="link-underline">{tr(f.name, locale)}</Link><span className={f.stockMeters <= 0 ? "text-[#9b2c2c]" : ""}>{formatNumber(f.stockMeters, locale)} m</span></li>)}</ul>
            )}
          </Panel>
          {s.pendingReviews > 0 && <Panel title={t("reviews")}><Link href="/admin/reviews" className="link-underline text-sm">{t("reviewsWaiting", { count: s.pendingReviews })}</Link></Panel>}
        </div>
      </div>
    </div>
  );
}
