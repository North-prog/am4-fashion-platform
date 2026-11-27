import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMeta } from "@/server/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-utils";
import { getCollection, listCategories, listCollections, listModels } from "@/server/services/content";
import { EditorialImage } from "@/components/brand/editorial-image";
import { Reveal } from "@/components/brand/reveal";
import { ModelCard } from "@/components/catalog/model-card";
import { CollectionCard } from "@/components/catalog/collection-card";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const c = await getCollection(slug);
  if (!c) return {};
  return pageMeta(locale, `/collections/${slug}`, { title: tr(c.title, locale), description: tr(c.subtitle, locale) || tr(c.description, locale) });
}

export default async function CollectionPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const collection = await getCollection(slug);
  if (!collection) notFound();
  const t = await getTranslations();
  const [models, categories, all] = await Promise.all([listModels({ collectionId: collection.id }), listCategories(), listCollections()]);
  const others = all.filter((c) => c.id !== collection.id).slice(0, 2);
  const catName = (id: string) => tr(categories.find((c) => c.id === id)?.name, locale);
  const gallery = collection.gallery ?? [];

  return (
    <>
      <section className="relative pt-24">
        <div className="container-x grid gap-10 pb-16 md:grid-cols-12 md:items-end md:pb-24">
          <div className="md:col-span-5">
            <nav aria-label="Breadcrumb" className="eyebrow mb-8"><Link href="/collections" className="link-underline">{t("collections.title")}</Link> / {[collection.season, collection.year].filter(Boolean).join(" ")}</nav>
            <h1 className="display animate-rise text-6xl md:text-8xl">{tr(collection.title, locale)}</h1>
            {collection.subtitle && <p className="display mt-6 text-2xl text-muted">{tr(collection.subtitle, locale)}</p>}
            {collection.description && <p className="mt-8 max-w-md whitespace-pre-line text-muted">{tr(collection.description, locale)}</p>}
          </div>
          <div className="md:col-span-7">
            <EditorialImage media={collection.cover} locale={locale} priority className="aspect-[4/3]" imgClassName="animate-slow-zoom" />
          </div>
        </div>
      </section>

      {gallery.length > 0 && (
        <section className="container-x pb-24" aria-label="Gallery">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-12">
            {gallery.map((m, i) => (
              <Reveal key={i} delay={(i % 3) * 100} className={["md:col-span-4", "md:col-span-5 md:mt-16", "md:col-span-3 md:mt-32"][i % 3]}>
                <EditorialImage media={m} locale={locale} className="aspect-[3/4]" />
                {m.caption && <p className="mt-2 text-xs text-muted">{tr(m.caption, locale)}</p>}
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <section className="border-t border-line py-20">
        <div className="container-x">
          <div className="mb-12 flex items-end justify-between gap-6">
            <h2 className="display text-4xl md:text-5xl">{t("collections.inCollection")}</h2>
            <p className="eyebrow">{t("common.designs", { count: models.length })}</p>
          </div>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-8 lg:grid-cols-4">
            {models.map((m) => <li key={m.id}><ModelCard model={m} locale={locale} categoryName={catName(m.categoryId)} /></li>)}
          </ul>
        </div>
      </section>

      {others.length > 0 && (
        <section className="bg-surface py-20">
          <div className="container-x">
            <h2 className="display mb-12 text-4xl">{t("collections.allCollections")}</h2>
            <div className="grid gap-10 md:grid-cols-2">
              {others.map((c) => <CollectionCard key={c.id} collection={c} locale={locale} aspect="aspect-[16/10]" cta={t("common.viewCollection")} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
