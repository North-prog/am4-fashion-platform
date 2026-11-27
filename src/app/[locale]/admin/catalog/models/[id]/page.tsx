import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { asc, eq } from "drizzle-orm";
import { Link } from "@/i18n/navigation";
import { adminPage } from "@/server/admin/guard";
import { getDb, schema } from "@/server/db";
import { tr } from "@/lib/i18n-utils";
import { ModelForm } from "@/components/admin/model-form";

export default async function AdminModel({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  await adminPage();
  const t = await getTranslations("admin.catalog");
  const db = await getDb();
  const model = id === "new" ? null : await db.query.garmentModels.findFirst({ where: eq(schema.garmentModels.id, id) });
  if (id !== "new" && !model) notFound();
  const [cats, cols, settings] = await Promise.all([
    db.select({ id: schema.categories.id, name: schema.categories.name }).from(schema.categories).orderBy(asc(schema.categories.sortOrder)),
    db.select({ id: schema.collections.id, title: schema.collections.title }).from(schema.collections).orderBy(asc(schema.collections.sortOrder)),
    db.query.siteSettings.findFirst({ where: eq(schema.siteSettings.id, "site") }),
  ]);
  return (
    <div className="space-y-6">
      <Link href="/admin/catalog" className="link-underline text-sm">← {t("title")}</Link>
      <h1 className="display text-4xl">{model ? tr(model.name, locale) : t("newModel")}</h1>
      {model?.isPublished && <Link href={`/designs/${model.slug}`} className="link-underline text-sm">{t("viewPublic")}</Link>}
      <ModelForm model={model ?? null} categories={cats.map((c) => ({ value: c.id, label: tr(c.name, locale) }))}
        collections={cols.map((c) => ({ value: c.id, label: tr(c.title, locale) }))} defaultCurrency={settings?.data.commerce.currency ?? "USD"} />
    </div>
  );
}
