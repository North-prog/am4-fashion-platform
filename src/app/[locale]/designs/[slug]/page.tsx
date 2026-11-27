import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMeta } from "@/server/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-utils";
import { getModel, listCategories, listCollections, relatedModels } from "@/server/services/content";
import { Gallery } from "@/components/catalog/gallery";
import { ModelCard } from "@/components/catalog/model-card";
import { Price } from "@/components/catalog/price";
import { FavoriteButton } from "@/components/account/favorite-button";
import { getCurrentUser } from "@/server/auth/session";
import { isFavorite } from "@/server/services/account";
import { approvedReviews } from "@/server/services/reviews";
import { formatDate } from "@/components/account/ui";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const m = await getModel(slug);
  if (!m) return {};
  return pageMeta(locale, `/designs/${slug}`, { title: tr(m.name, locale), description: tr(m.summary, locale) });
}

export default async function DesignPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const model = await getModel(slug);
  if (!model) notFound();
  const t = await getTranslations();
  const [categories, collections, related] = await Promise.all([listCategories(), listCollections(), relatedModels(model)]);
  const category = categories.find((c) => c.id === model.categoryId);
  const collection = collections.find((c) => c.id === model.collectionId);
  const catName = (id: string) => tr(categories.find((c) => c.id === id)?.name, locale);
  const requestHref = { pathname: "/contact", query: { kind: "custom_order", design: model.slug } } as const;
  const user = await getCurrentUser();
  const [fav, reviews] = await Promise.all([user ? isFavorite(user.id, model.id) : false, approvedReviews(model.id)]);
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <>
      <section className="container-x grid gap-12 pt-28 pb-20 md:grid-cols-12 md:pt-32">
        <div className="md:col-span-7">
          <Gallery images={model.images ?? []} locale={locale} labels={{ previous: t("common.previous"), next: t("common.next") }} />
        </div>
        <div className="md:col-span-5 md:col-start-8">
          <div className="md:sticky md:top-28">
            <nav aria-label="Breadcrumb" className="eyebrow mb-8">
              <Link href="/collections" className="link-underline">{t("collections.title")}</Link>
              {category && <> / <Link href={{ pathname: "/collections", query: { category: category.slug }, hash: "designs" }} className="link-underline">{tr(category.name, locale)}</Link></>}
            </nav>
            <h1 className="display text-5xl md:text-7xl">{tr(model.name, locale)}</h1>
            <Price priceType={model.priceType} basePrice={model.basePrice} currency={model.currency} locale={locale} className="mt-6 block text-lg" />
            {model.summary && <p className="display mt-8 text-2xl leading-snug text-muted">{tr(model.summary, locale)}</p>}
            {model.description && <p className="mt-6 whitespace-pre-line text-muted">{tr(model.description, locale)}</p>}

            <dl className="mt-10 divide-y divide-line border-y border-line text-sm">
              {category && <div className="flex justify-between gap-6 py-4"><dt className="text-muted">{t("collections.category_label")}</dt><dd>{tr(category.name, locale)}</dd></div>}
              {collection && <div className="flex justify-between gap-6 py-4"><dt className="text-muted">{t("collections.collection_label")}</dt><dd><Link href={`/collections/${collection.slug}`} className="link-underline">{tr(collection.title, locale)}</Link></dd></div>}
              {model.leadTimeWeeks && <div className="flex justify-between gap-6 py-4"><dt className="text-muted">{t("collections.leadTimeLabel")}</dt><dd>{t("common.leadTime", { weeks: model.leadTimeWeeks })}</dd></div>}
            </dl>

            {(model.details?.length ?? 0) > 0 && (
              <div className="mt-10">
                <h2 className="eyebrow mb-4">{t("collections.details")}</h2>
                <ul className="space-y-2 text-sm">
                  {model.details!.map((d, i) => <li key={i} className="flex gap-3"><span aria-hidden className="text-accent">—</span>{tr(d, locale)}</li>)}
                </ul>
              </div>
            )}
            {model.isCustomizable && <p className="mt-8 border-s-2 border-accent ps-4 text-sm">{t("collections.customizable")}</p>}

            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              {model.isCustomizable
                ? <Link href={{ pathname: "/studio", query: { model: model.slug } }} className="btn btn-solid flex-1">{t("common.customize")}</Link>
                : <Link href={requestHref} className="btn btn-solid flex-1">{t("common.requestDesign")}</Link>}
              <Link href="/booking" className="btn btn-outline flex-1">{t("common.bookConsultation")}</Link>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <FavoriteButton modelId={model.id} slug={model.slug} initial={fav} signedIn={!!user} />
              {model.isCustomizable && <Link href={requestHref} className="link-underline text-sm text-muted">{t("common.askQuestion")}</Link>}
            </div>
            {reviews.length > 0 && <p className="mt-6 text-sm"><span aria-hidden className="text-accent">{"★".repeat(Math.round(avg))}</span> {t("reviews.summary", { avg: avg.toFixed(1), count: reviews.length })}</p>}
          </div>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="border-t border-line py-20" aria-labelledby="reviews">
          <div className="container-x">
            <h2 id="reviews" className="display mb-10 text-4xl md:text-5xl">{t("reviews.title")}</h2>
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {reviews.map((r) => (
                <li key={r.id} className="border border-line p-6">
                  <p aria-label={t("reviews.rating", { rating: r.rating })} className="text-accent">{"★".repeat(r.rating)}<span className="text-line">{"★".repeat(5 - r.rating)}</span></p>
                  {r.title && <p className="display mt-3 text-2xl" dir="auto">{r.title}</p>}
                  <p className="mt-3 text-sm text-muted" dir="auto">{r.body}</p>
                  <p className="mt-4 text-xs text-muted">{r.authorName} · {formatDate(r.createdAt, locale)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="border-t border-line py-20">
          <div className="container-x">
            <h2 className="display mb-12 text-4xl md:text-5xl">{t("collections.related")}</h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-8 lg:grid-cols-4">
              {related.map((m) => <li key={m.id}><ModelCard model={m} locale={locale} categoryName={catName(m.categoryId)} /></li>)}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
