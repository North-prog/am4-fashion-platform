import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/server/seo";
import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-utils";
import type { HomeContent } from "@/lib/content-types";
import {
  getContentBlock, getSettings, listCategories, listCollections, listModels, listPortfolio, listTestimonials,
} from "@/server/services/content";
import { EditorialImage } from "@/components/brand/editorial-image";
import { Reveal } from "@/components/brand/reveal";
import { SectionHeading } from "@/components/brand/section-heading";
import { CollectionCard } from "@/components/catalog/collection-card";
import { ModelCard } from "@/components/catalog/model-card";
import { ProjectCard } from "@/components/portfolio/project-card";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta(locale, "");
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const [settings, content, collections, models, categories, projects, testimonials] = await Promise.all([
    getSettings(),
    getContentBlock<HomeContent>("home"),
    listCollections({ featuredOnly: true }),
    listModels({ featuredOnly: true, limit: 8 }),
    listCategories(),
    listPortfolio({ featuredOnly: true, limit: 3 }),
    listTestimonials(),
  ]);
  const catName = (id: string | null) => tr(categories.find((c) => c.id === id)?.name, locale);
  const topCategories = categories.filter((c) => !c.parentId && c.isFeatured);
  const L = (v: Parameters<typeof tr>[0]) => tr(v, locale);

  return (
    <>
      {/* Hero */}
      {content && (
        <section className="relative min-h-[100svh] overflow-hidden pt-24">
          <div className="container-x grid min-h-[calc(100svh-6rem)] items-end gap-10 pb-12 lg:grid-cols-12 lg:items-center lg:pb-20">
            <div className="relative z-10 lg:col-span-6 xl:col-span-5">
              <p className="eyebrow animate-rise mb-8">{L(content.hero.eyebrow)}</p>
              <h1 className="display animate-rise text-[clamp(3.25rem,9vw,8.5rem)] rtl:text-[clamp(2.75rem,6.5vw,6rem)]" style={{ animationDelay: "120ms" }}>
                {L(content.hero.title)}
              </h1>
              <p className="animate-rise mt-8 max-w-md text-lg text-muted" style={{ animationDelay: "240ms" }}>{L(content.hero.subtitle)}</p>
              <div className="animate-rise mt-10 flex flex-wrap gap-4" style={{ animationDelay: "360ms" }}>
                <Link href="/collections" className="btn btn-solid">{t("home.featuredCollections")}</Link>
                <Link href="/booking" className="btn btn-outline">{t("common.bookConsultation")}</Link>
              </div>
            </div>
            <div className="relative lg:col-span-6 lg:col-start-7 xl:col-span-6 xl:col-start-7 image-overlay">
              <div className="grid grid-cols-12 gap-4">
                <EditorialImage media={content.hero.image} locale={locale} priority className="col-span-12 aspect-[4/5] sm:col-span-8 lg:aspect-[3/4]" imgClassName="animate-slow-zoom" />
                {content.hero.secondaryImage && (
                  <EditorialImage media={content.hero.secondaryImage} locale={locale} className="col-span-4 hidden aspect-[3/5] self-end sm:block" />
                )}
              </div>
            </div>
          </div>
          <div className="container-x hidden pb-8 lg:block"><p className="eyebrow">{t("home.scroll")} ↓</p></div>
        </section>
      )}

      {/* Brand introduction */}
      {content && (
        <section className="border-t border-line py-24 md:py-36">
          <Reveal className="container-x grid gap-10 md:grid-cols-12">
            <p className="eyebrow md:col-span-3">{L(content.intro.eyebrow)}</p>
            <div className="md:col-span-8">
              <p className="display text-3xl md:text-5xl lg:text-6xl">{L(content.intro.statement)}</p>
              <p className="mt-10 max-w-xl text-muted md:text-lg">{L(content.intro.body)}</p>
            </div>
          </Reveal>
        </section>
      )}
      <hr className="section-divider" />

      {/* Featured collections */}
      {collections.length > 0 && (
        <section className="py-20 md:py-28">
          <div className="container-x">
            <SectionHeading eyebrow={t("nav.collections")} title={t("home.featuredCollections")} className="mb-14"
              action={<Link href="/collections" className="eyebrow !text-ink link-underline pb-1">{t("common.viewAll")}</Link>} />
            <div className="grid gap-x-8 gap-y-16 md:grid-cols-12">
              {collections.slice(0, 3).map((c, i) => (
                <Reveal key={c.id} delay={i * 120} className={`card ${i === 0 ? "md:col-span-7" : i === 1 ? "md:col-span-5 md:mt-40" : "md:col-span-6 md:col-start-4"}`}>
                  <CollectionCard collection={c} locale={locale} aspect={i === 0 ? "aspect-[4/5]" : i === 1 ? "aspect-[3/4]" : "aspect-[16/10]"} cta={t("common.viewCollection")} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Signature designs */}
      {models.length > 0 && (
        <section className="bg-surface py-20 md:py-28">
          <div className="container-x">
            <SectionHeading eyebrow={t("nav.studio")} title={t("home.featuredDesigns")} className="mb-14"
              action={<Link href="/collections#designs" className="eyebrow !text-ink link-underline pb-1">{t("common.viewAll")}</Link>} />
          </div>
          <div className="container-x">
            <ul className="-mx-5 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-6 md:mx-0 md:grid md:grid-cols-2 md:gap-8 md:overflow-visible md:px-0 lg:grid-cols-4">
              {models.map((m, i) => (
                <li key={m.id} className="w-[72vw] shrink-0 snap-start sm:w-[44vw] md:w-auto">
                  <Reveal delay={(i % 4) * 100} className="card"><ModelCard model={m} locale={locale} categoryName={catName(m.categoryId)} /></Reveal>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs text-muted">{t("common.conceptNote")}</p>
          </div>
        </section>
      )}
      <hr className="section-divider" />

      {/* Designer */}
      {content && (
        <section className="py-24 md:py-36">
          <div className="container-x grid items-center gap-12 md:grid-cols-12">
            <Reveal className="md:col-span-5">
              <EditorialImage media={content.designer.image} locale={locale} className="aspect-[4/5]" />
            </Reveal>
            <Reveal delay={150} className="md:col-span-6 md:col-start-7">
              <p className="eyebrow mb-6">{L(content.designer.eyebrow)}</p>
              <h2 className="display mb-8 text-4xl md:text-6xl">{L(content.designer.title)}</h2>
              <p className="mb-6 whitespace-pre-line text-muted md:text-lg">{L(content.designer.body)}</p>
              <p className="display mb-10 text-2xl">{L(settings.designer.name)}<span className="block text-base text-muted font-sans">{L(settings.designer.title)}</span></p>
              <Link href="/about" className="btn btn-outline">{t("common.readMore")}</Link>
            </Reveal>
          </div>
        </section>
      )}
      <hr className="section-divider" />

      {/* Categories */}
      {topCategories.length > 0 && (
        <section className="border-t border-line py-20 md:py-28">
          <div className="container-x">
            <SectionHeading eyebrow={t("collections.category")} title={t("home.categories")} className="mb-14" />
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
              {topCategories.map((c, i) => (
                <li key={c.id}>
                  <Reveal delay={i * 80}>
                    <Link href={{ pathname: "/collections", query: { category: c.slug } }} className="group block">
                      <EditorialImage media={c.image} locale={locale} className="aspect-[3/4]" imgClassName="transition-transform duration-1000 group-hover:scale-105" />
                      <p className="mt-3 text-sm uppercase tracking-[0.18em] rtl:tracking-normal">{L(c.name)}</p>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <hr className="section-divider" />

      {/* Portfolio */}
      {projects.length > 0 && (
        <section className="bg-ink py-20 text-paper md:py-28">
          <div className="container-x [--color-muted:color-mix(in_srgb,var(--color-paper)_65%,transparent)]">
            <SectionHeading eyebrow={t("nav.portfolio")} title={t("home.portfolio")} className="mb-14"
              action={<Link href="/portfolio" className="eyebrow !text-paper link-underline pb-1">{t("common.viewAll")}</Link>} />
            <div className="grid gap-10 md:grid-cols-3">
              {projects.map((p, i) => (
                <Reveal key={p.id} delay={i * 120} className={`card ${i === 1 ? "md:mt-24" : ""}`}>
                  <ProjectCard project={p} locale={locale} categoryName={catName(p.categoryId)} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
      <hr className="section-divider" />

      {/* Process */}
      {content && content.process.steps.length > 0 && (
        <section className="py-24 md:py-36">
          <div className="container-x">
            <SectionHeading eyebrow={L(content.process.eyebrow)} title={L(content.process.title)} className="mb-16" />
            <ol className="grid gap-px bg-line md:grid-cols-2 lg:grid-cols-4">
              {content.process.steps.map((s, i) => (
                <li key={i} className="bg-paper p-8 md:p-10">
                  <Reveal delay={i * 100}>
                    <span className="display block text-5xl text-accent">{new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en", { minimumIntegerDigits: 2 }).format(i + 1)}</span>
                    <h3 className="display mt-8 mb-4 text-2xl">{L(s.title)}</h3>
                    <p className="text-sm leading-relaxed text-muted">{L(s.body)}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="border-t border-line bg-surface py-24 md:py-32">
          <div className="container-x">
            <p className="eyebrow mb-14 text-center">{t("home.testimonials")}</p>
            <ul className="grid gap-16 md:grid-cols-3">
              {testimonials.slice(0, 3).map((q, i) => (
                <li key={q.id}>
                  <Reveal delay={i * 120} as="article">
                    <blockquote className="display text-2xl leading-snug md:text-[1.7rem]">{locale === "fa" ? "«" : "“"}{L(q.quote)}{locale === "fa" ? "»" : "”"}</blockquote>
                    <p className="mt-6 text-sm">{L(q.author)}{q.location && <span className="text-muted"> — {L(q.location)}</span>}</p>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <hr className="section-divider" />

      {/* CTA */}
      {content && (
        <section className="relative overflow-hidden">
          <div className="container-x grid items-center gap-12 py-24 md:grid-cols-12 md:py-36">
            <Reveal className="md:col-span-7">
              <h2 className="display text-5xl md:text-7xl">{L(content.cta.title)}</h2>
              <p className="mt-8 max-w-lg text-muted md:text-lg">{L(content.cta.body)}</p>
              <div className="mt-10 flex flex-wrap gap-4">
                <Link href="/booking" className="btn btn-solid">{t("common.bookConsultation")}</Link>
                <Link href="/contact" className="btn btn-outline">{t("nav.contact")}</Link>
              </div>
            </Reveal>
            {content.cta.image && (
              <Reveal delay={150} className="md:col-span-4 md:col-start-9">
                <EditorialImage media={content.cta.image} locale={locale} className="aspect-[3/4]" />
              </Reveal>
            )}
          </div>
        </section>
      )}
    </>
  );
}
