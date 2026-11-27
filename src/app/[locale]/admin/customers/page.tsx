import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staffPage } from "@/server/admin/guard";
import { listCustomers } from "@/server/services/admin";
import { formatDate } from "@/components/account/ui";

export default async function AdminCustomers({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const { locale } = await params;
  await staffPage();
  const { q } = await searchParams;
  const t = await getTranslations("admin.customers");
  const tr = await getTranslations("admin.roles");
  const rows = await listCustomers(q?.slice(0, 100));
  return (
    <div className="space-y-6">
      <h1 className="display text-4xl">{t("title")}</h1>
      <form role="search" className="flex gap-3"><input name="q" defaultValue={q} placeholder={t("search")} aria-label={t("search")} className="field max-w-sm" /><button className="btn btn-outline min-h-10">{t("filter")}</button></form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-xs text-muted"><tr className="border-b border-line"><th className="py-2 text-start">{t("name")}</th><th className="text-start">{t("email")}</th><th className="text-start">{t("role")}</th><th className="text-end">{t("orders")}</th><th className="text-end">{t("joined")}</th></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((u) => (
              <tr key={u.id} className={u.isActive ? "" : "text-muted line-through"}>
                <td className="py-3"><Link href={`/admin/customers/${u.id}`} className="link-underline">{u.name}</Link></td>
                <td dir="ltr" className="text-start">{u.email}</td>
                <td>{tr(u.role)}</td>
                <td className="text-end">{u.orderCount}</td>
                <td className="text-end text-muted">{formatDate(u.createdAt, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
