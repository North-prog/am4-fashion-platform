import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { adminPage } from "@/server/admin/guard";
import { getPricingConfig, listColors, listFabrics } from "@/server/services/studio";
import { adjustStock, saveColor } from "@/server/admin/catalog-actions";
import { formatMoney, formatNumber, tr } from "@/lib/i18n-utils";
import { ActionForm, Checkbox, Input, Submit } from "@/components/forms/action-form";
import { LocalizedInput } from "@/components/admin/fields";
import { Panel } from "@/components/account/ui";

export default async function AdminFabrics({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await adminPage();
  const t = await getTranslations("admin.fabrics");
  const [fabrics, colors, pricing] = await Promise.all([listFabrics(true), listColors(true), getPricingConfig()]);
  type C = (typeof colors)[number];
  const colorForm = (c?: C) => (
    <ActionForm action={saveColor} successText={t("saved")} className="grid gap-3">
      {c && <input type="hidden" name="id" value={c.id} />}
      <LocalizedInput name="name" label={t("colorName")} value={c?.name} required />
      <div className="grid grid-cols-2 gap-3"><Input name="hex" label={t("hex")} type="color" defaultValue={c?.hex ?? "#c8b8a0"} /><Input name="sortOrder" label={t("sort")} defaultValue={String(c?.sortOrder ?? 0)} dir="ltr" /></div>
      <Checkbox name="isActive" label={t("active")} defaultChecked={c?.isActive ?? true} />
      <Submit className="btn btn-outline self-start">{c ? t("save") : t("add")}</Submit>
    </ActionForm>
  );
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-4xl">{t("title")}</h1>
        <Link href="/admin/fabrics/new" className="btn btn-solid min-h-10">{t("newFabric")}</Link>
      </div>
      <Panel title={t("inventory")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-xs text-muted"><tr className="border-b border-line"><th className="py-2 text-start">{t("name")}</th><th className="text-start">{t("material")}</th><th className="text-end">{t("pricePerMeter")}</th><th className="text-end">{t("stock")}</th><th className="text-end">{t("adjust")}</th></tr></thead>
            <tbody className="divide-y divide-line">
              {fabrics.map((f) => {
                const low = f.stockMeters <= f.lowStockMeters;
                return (
                  <tr key={f.id} className={f.isActive ? "" : "text-muted"}>
                    <td className="py-2"><Link href={`/admin/fabrics/${f.id}`} className="link-underline">{tr(f.name, locale)}</Link>{!f.isActive && <span className="text-xs"> · {t("inactive")}</span>}</td>
                    <td>{f.material} · {t(`patterns.${f.pattern}`)}</td>
                    <td className="text-end">{formatMoney(f.pricePerMeter, pricing.currency, locale)}</td>
                    <td className={`text-end ${low ? "font-semibold text-[#9b2c2c]" : ""}`}>{formatNumber(f.stockMeters, locale)} m{low ? ` · ${t("low")}` : ""}</td>
                    <td className="text-end">
                      <ActionForm action={adjustStock} reset className="inline-flex items-center gap-2">
                        <input type="hidden" name="id" value={f.id} />
                        <input name="delta" aria-label={t("adjust")} placeholder="+10 / -2.5" className="field w-24 py-1 text-sm" dir="ltr" inputMode="decimal" />
                        <Submit className="btn btn-outline min-h-8 px-3 text-xs">{t("apply")}</Submit>
                      </ActionForm>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">{t("inventoryNote")}</p>
      </Panel>
      <Panel title={t("colors")}>
        <ul className="divide-y divide-line">
          {colors.map((c) => (
            <li key={c.id}><details className="py-2"><summary className="flex cursor-pointer items-center gap-3"><span aria-hidden className="inline-block h-5 w-5 border border-line" style={{ background: c.hex }} />{tr(c.name, locale)}{!c.isActive && <span className="text-xs text-muted"> · {t("inactive")}</span>}</summary><div className="mt-3">{colorForm(c)}</div></details></li>
          ))}
          <li><details className="py-2"><summary className="cursor-pointer text-accent">+ {t("addColor")}</summary><div className="mt-3">{colorForm()}</div></details></li>
        </ul>
      </Panel>
    </div>
  );
}
