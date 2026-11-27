import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/server/auth/session";
import { listMeasurementProfiles, listNotifications, listOrdersForUser, listSavedDesigns } from "@/server/services/account";
import { listStatuses } from "@/server/services/orders";
import { formatMoney, tr } from "@/lib/i18n-utils";
import { formatDate, Panel, StatusBadge } from "@/components/account/ui";

export default async function AccountOverview({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const user = await requireUser();
  const t = await getTranslations("account");
  const [orders, designs, profiles, notes, statuses] = await Promise.all([
    listOrdersForUser(user.id), listSavedDesigns(user.id), listMeasurementProfiles(user.id), listNotifications(user.id, 5), listStatuses(true),
  ]);
  const status = (k: string) => statuses.find((s) => s.key === k);
  const active = orders.filter((o) => !status(o.statusKey)?.isTerminal);
  const stats = [
    { label: t("stats.activeOrders"), value: active.length, href: "/account/orders" },
    { label: t("stats.savedDesigns"), value: designs.length, href: "/account/designs" },
    { label: t("stats.measurementProfiles"), value: profiles.length, href: "/account/measurements" },
  ] as const;
  return (
    <div className="space-y-10">
      <ul className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <li key={s.href}><Link href={s.href} className="block border border-line p-6 transition-colors hover:border-ink">
            <p className="display text-5xl">{s.value}</p><p className="eyebrow mt-3">{s.label}</p>
          </Link></li>
        ))}
      </ul>
      {profiles.length === 0 && (
        <Panel title={t("measurements.title")}>
          <p className="mb-4 text-muted">{t("overview.noMeasurements")}</p>
          <Link href="/account/measurements/new" className="btn btn-outline">{t("measurements.add")}</Link>
        </Panel>
      )}
      <Panel title={t("overview.recentOrders")}>
        {orders.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-4"><p className="text-muted">{t("orders.empty")}</p><Link href="/studio" className="btn btn-solid">{t("newDesign")}</Link></div>
        ) : (
          <ul className="divide-y divide-line">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id}><Link href={`/account/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-4 py-4 hover:text-accent">
                <span><span className="block font-medium" dir="ltr">{o.number}</span><span className="text-sm text-muted">{tr(o.design.modelName, locale)} · {formatDate(o.createdAt, locale)}</span></span>
                <span className="flex items-center gap-4"><span className="text-sm">{formatMoney(o.quotedTotal ?? o.estimate.total, o.currency, locale)}</span><StatusBadge label={tr(status(o.statusKey)?.label, locale) || o.statusKey} phase={status(o.statusKey)?.phase} /></span>
              </Link></li>
            ))}
          </ul>
        )}
      </Panel>
      {notes.length > 0 && (
        <Panel title={t("overview.latest")}>
          <ul className="space-y-3 text-sm">
            {notes.map((n) => <li key={n.id} className="flex justify-between gap-4"><span className={n.readAt ? "text-muted" : ""}>{n.title}</span><span className="shrink-0 text-muted">{formatDate(n.createdAt, locale)}</span></li>)}
          </ul>
        </Panel>
      )}
    </div>
  );
}
