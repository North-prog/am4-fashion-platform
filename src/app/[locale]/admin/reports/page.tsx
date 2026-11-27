import { getTranslations } from "next-intl/server";
import { staffPage } from "@/server/admin/guard";
import { reports } from "@/server/services/admin";
import { getPricingConfig } from "@/server/services/studio";
import { listStatuses } from "@/server/services/orders";
import { formatMoney, formatNumber, tr } from "@/lib/i18n-utils";
import { Panel } from "@/components/account/ui";

export default async function AdminReports({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await staffPage();
  const t = await getTranslations("admin.reports");
  const [r, cfg, statuses] = await Promise.all([reports(12), getPricingConfig(), listStatuses(true)]);
  const cur = cfg.currency;
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - (11 - i)); return d.toISOString().slice(0, 7); });
  const ordersBy = Object.fromEntries(r.ordersByMonth.map((x) => [x.month, Number(x.n)]));
  const salesBy = Object.fromEntries(r.salesByMonth.filter((x) => x.currency === cur).map((x) => [x.month, Number(x.total)]));
  const maxOrders = Math.max(1, ...months.map((m) => ordersBy[m] ?? 0));
  const maxSales = Math.max(1, ...months.map((m) => salesBy[m] ?? 0));
  const monthLabel = (m: string) => new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-GB", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));
  const avgQuote = r.totals && Number(r.totals.quotedN) > 0 ? Number(r.totals.quoted) / Number(r.totals.quotedN) : 0;
  const totalSales = Object.values(salesBy).reduce((a, b) => a + b, 0);
  const bars = (data: Record<string, number>, max: number, fmt: (n: number) => string, label: string) => (
    <figure>
      <div className="flex h-48 items-end gap-1" role="img" aria-label={label}>
        {months.map((m) => {
          const v = data[m] ?? 0;
          return (
            <div key={m} className="group flex h-full flex-1 flex-col justify-end" title={`${monthLabel(m)}: ${fmt(v)}`}>
              <span className="mb-1 hidden text-center text-[0.6rem] text-muted group-hover:block">{fmt(v)}</span>
              <span className="block w-full rounded-t-sm bg-ink" style={{ height: `${Math.max(v ? 2 : 0, (v / max) * 100)}%` }} />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1 text-[0.6rem] text-muted">{months.map((m) => <span key={m} className="flex-1 truncate text-center">{monthLabel(m)}</span>)}</div>
      <table className="sr-only"><tbody>{months.map((m) => <tr key={m}><th>{monthLabel(m)}</th><td>{fmt(data[m] ?? 0)}</td></tr>)}</tbody></table>
    </figure>
  );
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-4xl">{t("title")}</h1>
        <a href="/api/admin/orders.csv" className="btn btn-outline min-h-10">{t("export")}</a>
      </div>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          [t("totalOrders"), formatNumber(Number(r.totals?.n ?? 0), locale)],
          [t("sales12"), formatMoney(totalSales, cur, locale)],
          [t("avgQuote"), formatMoney(Math.round(avgQuote), cur, locale)],
          [t("collected"), formatMoney(Number(r.totals?.paid ?? 0), cur, locale)],
        ].map(([l, v]) => <li key={l} className="border border-line p-4"><p className="display text-3xl">{v}</p><p className="mt-2 text-xs text-muted">{l}</p></li>)}
      </ul>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title={t("salesByMonth", { currency: cur })}>{bars(salesBy, maxSales, (n) => formatMoney(n, cur, locale), t("salesByMonth", { currency: cur }))}<p className="mt-3 text-xs text-muted">{t("salesNote")}</p></Panel>
        <Panel title={t("ordersByMonth")}>{bars(ordersBy, maxOrders, (n) => formatNumber(n, locale), t("ordersByMonth"))}</Panel>
        <Panel title={t("byStatus")}>
          <ul className="divide-y divide-line text-sm">
            {r.byStatus.sort((a, b) => Number(b.n) - Number(a.n)).map((s) => <li key={s.statusKey} className="flex justify-between py-2"><span>{tr(statuses.find((x) => x.key === s.statusKey)?.label, locale) || s.statusKey}</span><span>{formatNumber(Number(s.n), locale)}</span></li>)}
            {r.byStatus.length === 0 && <li className="py-2 text-muted">{t("empty")}</li>}
          </ul>
        </Panel>
        <Panel title={t("topModels")}>
          <ul className="divide-y divide-line text-sm">
            {r.topModels.map((m) => <li key={m.modelId ?? "none"} className="flex justify-between gap-4 py-2"><span>{tr(m.name, locale) || "—"}</span><span>{formatNumber(Number(m.n), locale)} · {formatMoney(Number(m.value), cur, locale)}</span></li>)}
            {r.topModels.length === 0 && <li className="py-2 text-muted">{t("empty")}</li>}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
