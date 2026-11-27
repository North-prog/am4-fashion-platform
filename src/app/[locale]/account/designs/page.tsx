import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/server/auth/session";
import { listSavedDesigns } from "@/server/services/account";
import { getModelsByIds, listColors, listFabrics } from "@/server/services/studio";
import { deleteDesign } from "@/server/studio-actions";
import { tr } from "@/lib/i18n-utils";
import { formatDate, SectionTitle } from "@/components/account/ui";

export default async function SavedDesignsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const user = await requireUser();
  const t = await getTranslations("account.designs");
  const designs = await listSavedDesigns(user.id);
  const [models, fabrics, colors] = await Promise.all([getModelsByIds(designs.map((d) => d.modelId)), listFabrics(true), listColors(true)]);
  return (
    <div>
      <SectionTitle action={<Link href="/studio" className="btn btn-solid min-h-10 px-5">{t("new")}</Link>}>{t("title")}</SectionTitle>
      {designs.length === 0 ? <p className="border border-line p-8 text-muted">{t("empty")}</p> : (
        <ul className="divide-y divide-line border-y border-line">
          {designs.map((d) => {
            const model = models.find((m) => m.id === d.modelId);
            const fabric = fabrics.find((f) => f.id === d.fabricId);
            const color = colors.find((c) => c.id === d.colorId);
            return (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div className="flex items-center gap-4">
                  <span aria-hidden className="h-12 w-12 shrink-0 border border-line" style={{ background: color?.hex ?? "var(--color-surface)" }} />
                  <div>
                    <p className="display text-2xl">{d.name}</p>
                    <p className="text-sm text-muted">{[tr(model?.name, locale), tr(fabric?.name, locale), tr(color?.name, locale)].filter(Boolean).join(" · ")}</p>
                    <p className="text-xs text-muted">{t("updated", { date: formatDate(d.updatedAt, locale) })}</p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  {model ? <Link href={{ pathname: "/studio", query: { design: d.id } }} className="btn btn-outline min-h-10 px-5">{t("open")}</Link> : <span className="text-sm text-muted">{t("unavailable")}</span>}
                  <form action={deleteDesign}><input type="hidden" name="id" value={d.id} /><button className="text-sm text-muted hover:text-[#9b2c2c]">{t("delete")}</button></form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
