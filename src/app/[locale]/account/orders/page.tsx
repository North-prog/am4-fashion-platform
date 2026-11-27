import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/server/auth/session";
import { listOrdersForUser } from "@/server/services/account";
import { listStatuses } from "@/server/services/orders";
import { formatMoney, tr } from "@/lib/i18n-utils";
import { formatDate, SectionTitle, StatusBadge } from "@/components/account/ui";
import { GarmentPreview, slotsFromSelections } from "@/components/studio/garment-preview";

export default async function OrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const user = await requireUser();
  const t = await getTranslations("account.orders");
  const [orders, statuses] = await Promise.all([listOrdersForUser(user.id), listStatuses(true)]);
  return (
    <div>
      <SectionTitle>{t("title")}</SectionTitle>
      {orders.length === 0 ? (
        <div className="border border-line p-8"><p className="mb-4 text-muted">{t("empty")}</p><Link href="/studio" className="btn btn-solid">{t("start")}</Link></div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {orders.map((o) => {
            const s = statuses.find((x) => x.key === o.statusKey);
            return (
              <li key={o.id}>
                <Link href={`/account/orders/${o.id}`} className="flex items-center gap-5 py-5 hover:bg-surface">
                  <GarmentPreview silhouette={o.design.silhouette} slots={slotsFromSelections(o.design.selections)} color={o.design.color?.hex} pattern={o.design.fabric?.pattern} className="h-24 w-12 shrink-0" />
                  <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="display text-2xl">{tr(o.design.modelName, locale)}</p>
                      <p className="text-sm text-muted"><span dir="ltr">{o.number}</span> · {formatDate(o.createdAt, locale)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="text-sm">{o.quotedTotal != null ? formatMoney(o.quotedTotal, o.currency, locale) : t("estimate", { amount: formatMoney(o.estimate.total, o.currency, locale) })}</span>
                      <StatusBadge label={tr(s?.label, locale) || o.statusKey} phase={s?.phase} />
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
