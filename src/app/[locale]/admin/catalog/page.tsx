import { getTranslations } from "next-intl/server";
import { asc } from "drizzle-orm";
import { Link } from "@/i18n/navigation";
import { adminPage } from "@/server/admin/guard";
import { getDb, schema } from "@/server/db";
import { saveCategory, saveCollection } from "@/server/admin/catalog-actions";
import { formatMoney, tr } from "@/lib/i18n-utils";
import { ActionForm, Checkbox, Input, Select, Submit } from "@/components/forms/action-form";
import { LocalizedInput } from "@/components/admin/fields";
import { Panel } from "@/components/account/ui";

export default async function AdminCatalog({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await adminPage();
  const t = await getTranslations("admin.catalog");
  const db = await getDb();
  const [models, cats, cols] = await Promise.all([
    db.select().from(schema.garmentModels).orderBy(asc(schema.garmentModels.sortOrder)),
    db.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder)),
    db.select().from(schema.collections).orderBy(asc(schema.collections.sortOrder)),
  ]);
  type Cat = (typeof cats)[number];
  type Col = (typeof cols)[number];
  const catForm = (c?: Cat) => (
    <ActionForm action={saveCategory} successText={t("saved")} className="grid gap-4">
      {c && <input type="hidden" name="id" value={c.id} />}
      <LocalizedInput name="name" label={t("name")} value={c?.name} required />
      <div className="grid gap-4 md:grid-cols-3">
        <Input name="slug" label={t("slug")} defaultValue={c?.slug ?? ""} dir="ltr" />
        <Select name="parentId" label={t("parent")} defaultValue={c?.parentId ?? ""} options={[{ value: "", label: "—" }, ...cats.filter((x) => x.id !== c?.id).map((x) => ({ value: x.id, label: tr(x.name, locale) }))]} />
        <Input name="sortOrder" label={t("sort")} defaultValue={String(c?.sortOrder ?? 0)} inputMode="numeric" dir="ltr" />
      </div>
      <LocalizedInput name="description" label={t("description")} value={c?.description} multiline rows={2} />
      <div className="flex gap-6"><Checkbox name="isActive" label={t("active")} defaultChecked={c?.isActive ?? true} /><Checkbox name="isFeatured" label={t("featured")} defaultChecked={c?.isFeatured} /></div>
      <Submit>{c ? t("save") : t("add")}</Submit>
    </ActionForm>
  );
  const colForm = (c?: Col) => (
    <ActionForm action={saveCollection} successText={t("saved")} className="grid gap-4">
      {c && <input type="hidden" name="id" value={c.id} />}
      <LocalizedInput name="title" label={t("name")} value={c?.title} required />
      <LocalizedInput name="subtitle" label={t("subtitle")} value={c?.subtitle} />
      <div className="grid gap-4 md:grid-cols-4">
        <Input name="slug" label={t("slug")} defaultValue={c?.slug ?? ""} dir="ltr" />
        <Input name="season" label={t("season")} defaultValue={c?.season ?? ""} />
        <Input name="year" label={t("year")} defaultValue={c?.year ? String(c.year) : ""} inputMode="numeric" dir="ltr" />
        <Input name="sortOrder" label={t("sort")} defaultValue={String(c?.sortOrder ?? 0)} inputMode="numeric" dir="ltr" />
      </div>
      <LocalizedInput name="description" label={t("description")} value={c?.description} multiline rows={3} />
      <div className="flex gap-6"><Checkbox name="isPublished" label={t("published")} defaultChecked={c?.isPublished ?? true} /><Checkbox name="isFeatured" label={t("featured")} defaultChecked={c?.isFeatured} /></div>
      <Submit>{c ? t("save") : t("add")}</Submit>
    </ActionForm>
  );
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-4xl">{t("title")}</h1>
        <Link href="/admin/catalog/models/new" className="btn btn-solid min-h-10">{t("newModel")}</Link>
      </div>
      <Panel title={t("models")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-xs text-muted"><tr className="border-b border-line"><th className="py-2 text-start">{t("name")}</th><th className="text-start">{t("category")}</th><th className="text-start">{t("silhouette")}</th><th className="text-end">{t("price")}</th><th className="text-end">{t("status")}</th></tr></thead>
            <tbody className="divide-y divide-line">
              {models.map((m) => (
                <tr key={m.id}>
                  <td className="py-2"><Link href={`/admin/catalog/models/${m.id}`} className="link-underline">{tr(m.name, locale)}</Link></td>
                  <td>{tr(cats.find((c) => c.id === m.categoryId)?.name, locale)}</td>
                  <td>{t(`silhouettes.${m.silhouette}`)}</td>
                  <td className="text-end">{m.basePrice != null ? formatMoney(m.basePrice, m.currency, locale) : t("quoteOnly")}</td>
                  <td className="text-end text-xs">{m.isPublished ? t("published") : t("draft")}{m.isFeatured ? ` · ${t("featured")}` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title={t("categories")}>
        <ul className="divide-y divide-line">
          {cats.map((c) => (
            <li key={c.id}><details className="py-3"><summary className="cursor-pointer">{tr(c.name, locale)} {c.parentId && <span className="text-xs text-muted">· {tr(cats.find((x) => x.id === c.parentId)?.name, locale)}</span>}{!c.isActive && <span className="text-xs text-muted"> · {t("inactive")}</span>}</summary><div className="mt-4">{catForm(c)}</div></details></li>
          ))}
          <li><details className="py-3"><summary className="cursor-pointer text-accent">+ {t("addCategory")}</summary><div className="mt-4">{catForm()}</div></details></li>
        </ul>
      </Panel>
      <Panel title={t("collections")}>
        <ul className="divide-y divide-line">
          {cols.map((c) => (
            <li key={c.id}><details className="py-3"><summary className="cursor-pointer">{tr(c.title, locale)}{!c.isPublished && <span className="text-xs text-muted"> · {t("draft")}</span>}</summary><div className="mt-4">{colForm(c)}</div></details></li>
          ))}
          <li><details className="py-3"><summary className="cursor-pointer text-accent">+ {t("addCollection")}</summary><div className="mt-4">{colForm()}</div></details></li>
        </ul>
      </Panel>
    </div>
  );
}
