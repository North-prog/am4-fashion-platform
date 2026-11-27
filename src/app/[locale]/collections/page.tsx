import type { Metadata } from "next";
import { pageMeta } from "@/server/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-utils";
import { listCategories, listCollections, listModels, MODEL_SORTS, type ModelSort } from "@/server/services/content";
import { PageIntro } from "@/components/ui/page-intro";
import { CollectionCard } from "@/components/catalog/collection-card";
import { ModelCard } from "@/components/catalog/model-card";
import { AutoSubmitSelect } from "@/components/catalog/auto-submit-select";
import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/brand/reveal";

type Search = { category?: string; q?: string; sort?: string };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "collections" });
  return pageMeta(locale, "/collections", { title: t("title"), description: t("intro") });
}

export default async function CollectionsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Search> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("collections");
  const tn = await getTranslations("nav");
  const tc = await getTranslations("common");
  const sort: ModelSort = MODEL_SORTS.includes(sp.sort as ModelSort) ? (sp.sort as ModelSort) : "featured";
  const q = (sp.q ?? "").slice(0, 80);
  const [categories, collections, models] = await Promise.all([
    listCategories(),
    listCollections(),
    listModels({ categorySlug: sp.category, q: q || undefined, sort }),
  ]);
  const topCategories = categories.filter((c) => !c.parentId);
  const activeCategory = categories.find((c) => c.slug === sp.category);
  const catName = (id: string) => tr(categories.find((c) => c.id === id)?.name, locale);
  const filtersActive = Boolean(sp.category || q || sp.sort);
  const showCollections = !filtersActive;

  return (
    <>
      <PageIntro eyebrow={t("allCollections")} title={t("title")} intro={t("intro")} />

      {showCollections && collections.length > 0 && (
        <section className="container-x pb-24">
          <div className="grid gap-x-8 gap-y-16 md:grid-cols-2">
            {collections.map((c, i) => (
              <Reveal key={c.id} delay={(i % 2) * 120} className={i % 2 === 1 ? "md:mt-24" : ""}>
                <CollectionCard collection={c} locale={locale} cta={tc("viewCollection")} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <section id="designs" className="scroll-mt-24 border-t border-line pt-16 pb-28">
        <div className="container-x">
          <h2 className="display mb-10 text-4xl md:text-5xl">{activeCategory ? tr(activeCategory.name, locale) : t("allDesigns")}</h2>

          <form method="get" action="#designs" className="mb-12 flex flex-col gap-8" role="search" aria-label={t("filters")}>
            {sp.category && <input type="hidden" name="category" value={sp.category} />}
            <nav aria-label={t("category")}>
              <ul className="flex flex-wrap gap-2">
                <li>
                  <Link href={{ pathname: "/collections", query: { ...(q ? { q } : {}), ...(sp.sort ? { sort } : {}) }, hash: "designs" }}
                    aria-current={!sp.category ? "true" : undefined}
                    className={`inline-block border px-4 py-2 text-xs uppercase tracking-[0.16em] rtl:tracking-normal transition-colors ${!sp.category ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}>
                    {t("allCategories")}
                  </Link>
                </li>
                {topCategories.map((c) => {
                  const active = sp.category === c.slug;
                  return (
                    <li key={c.id}>
                      <Link href={{ pathname: "/collections", query: { category: c.slug, ...(q ? { q } : {}), ...(sp.sort ? { sort } : {}) }, hash: "designs" }}
                        aria-current={active ? "true" : undefined}
                        className={`inline-block border px-4 py-2 text-xs uppercase tracking-[0.16em] rtl:tracking-normal transition-colors ${active ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}>
                        {tr(c.name, locale)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="grid gap-6 md:grid-cols-12 md:items-end">
              <div className="md:col-span-6">
                <label htmlFor="q" className="eyebrow">{t("search")}</label>
                <input id="q" name="q" type="search" defaultValue={q} placeholder={t("searchPlaceholder")} className="field" maxLength={80} />
              </div>
              <div className="md:col-span-3">
                <label htmlFor="sort" className="eyebrow">{t("sort")}</label>
                <AutoSubmitSelect id="sort" name="sort" defaultValue={sort} className="field">
                  {MODEL_SORTS.map((s) => <option key={s} value={s}>{t(`sortOptions.${s}`)}</option>)}
                </AutoSubmitSelect>
              </div>
              <div className="flex gap-4 md:col-span-3 md:justify-end">
                <button type="submit" className="btn btn-solid min-h-11">{t("apply")}</button>
                {filtersActive && <Link href="/collections" className="btn btn-outline min-h-11">{t("clear")}</Link>}
              </div>
            </div>
          </form>

          <p className="eyebrow mb-8" aria-live="polite">{t("results", { count: models.length })}</p>
          {models.length === 0 ? (
            <EmptyState title={t("emptyTitle")} text={t("emptyText")} action={<Link href="/contact" className="btn btn-outline">{tn("contact")}</Link>} />
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-8 lg:grid-cols-4">
              {models.map((m, i) => (
                <li key={m.id}><Reveal delay={(i % 4) * 80}><ModelCard model={m} locale={locale} categoryName={catName(m.categoryId)} /></Reveal></li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
