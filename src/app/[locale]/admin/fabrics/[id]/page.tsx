import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { asc, eq } from "drizzle-orm";
import { Link } from "@/i18n/navigation";
import { adminPage } from "@/server/admin/guard";
import { getDb, schema } from "@/server/db";
import { listColors } from "@/server/services/studio";
import { tr } from "@/lib/i18n-utils";
import { FabricForm } from "@/components/admin/fabric-form";

export default async function AdminFabric({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  await adminPage();
  const t = await getTranslations("admin.fabrics");
  const db = await getDb();
  const fabric = id === "new" ? null : await db.query.fabrics.findFirst({ where: eq(schema.fabrics.id, id) });
  if (id !== "new" && !fabric) notFound();
  const [colors, cats] = await Promise.all([listColors(true), db.select({ id: schema.categories.id, name: schema.categories.name }).from(schema.categories).orderBy(asc(schema.categories.sortOrder))]);
  return (
    <div className="space-y-6">
      <Link href="/admin/fabrics" className="link-underline text-sm">← {t("title")}</Link>
      <h1 className="display text-4xl">{fabric ? tr(fabric.name, locale) : t("newFabric")}</h1>
      <FabricForm fabric={fabric ?? null} colors={colors.map((c) => ({ value: c.id, label: tr(c.name, locale) }))} categories={cats.map((c) => ({ value: c.id, label: tr(c.name, locale) }))} />
    </div>
  );
}
