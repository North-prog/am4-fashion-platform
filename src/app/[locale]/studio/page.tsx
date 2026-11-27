import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-utils";
import { listCategories } from "@/server/services/content";
import { PageIntro } from "@/components/ui/page-intro";
import { EditorialImage } from "@/components/brand/editorial-image";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "studio" });
  return { title: t("title"), description: t("intro") };
}

/** Phase 3 builds the interactive studio here. Until then this page is honest about its status. */
export default async function StudioPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const categories = (await listCategories()).filter((c) => !c.parentId);
  return (
    <>
      <PageIntro eyebrow={t("common.comingSoon")} title={t("studio.title")} intro={t("studio.intro")}>
        <p role="note" className="mt-10 max-w-2xl border-s-2 border-accent bg-surface p-6 text-sm">{t("studio.status")}</p>
      </PageIntro>
      <section className="container-x pb-16">
        <h2 className="display mb-10 text-3xl md:text-4xl">{t("studio.chooseCategory")}</h2>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={{ pathname: "/collections", query: { category: c.slug }, hash: "designs" }} className="group block">
                <EditorialImage media={c.image} locale={locale} className="aspect-[3/4]" imgClassName="transition-transform duration-1000 group-hover:scale-105" />
                <p className="mt-3 text-sm uppercase tracking-[0.18em] rtl:tracking-normal">{tr(c.name, locale)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="container-x flex flex-col gap-6 border-t border-line py-16 pb-28 md:flex-row md:items-center md:justify-between">
        <p className="display text-3xl">{t("studio.alternatives")}</p>
        <div className="flex flex-wrap gap-4">
          <Link href={{ pathname: "/contact", query: { kind: "custom_order" } }} className="btn btn-solid">{t("contact.form.kinds.custom_order")}</Link>
          <Link href="/booking" className="btn btn-outline">{t("common.bookConsultation")}</Link>
        </div>
      </section>
    </>
  );
}
