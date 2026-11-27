import type { Metadata } from "next";
import { pageMeta } from "@/server/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-utils";
import { listCategories, listPortfolio, portfolioStyles } from "@/server/services/content";
import { PageIntro } from "@/components/ui/page-intro";
import { ProjectCard } from "@/components/portfolio/project-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/brand/reveal";

type Search = { category?: string; style?: string };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "portfolio" });
  return pageMeta(locale, "/portfolio", { title: t("title"), description: t("intro") });
}

const chip = (active: boolean) =>
  `inline-block border px-4 py-2 text-xs uppercase tracking-[0.16em] rtl:tracking-normal transition-colors ${active ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`;

export default async function PortfolioPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Search> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations();
  const [categories, styles, projects] = await Promise.all([
    listCategories(), portfolioStyles(), listPortfolio({ categorySlug: sp.category, style: sp.style }),
  ]);
  const allProjects = sp.category || sp.style ? await listPortfolio() : projects;
  const usedAll = new Set(allProjects.map((p) => p.categoryId));
  const cats = categories.filter((c) => !c.parentId && (usedAll.has(c.id) || categories.some((k) => k.parentId === c.id && usedAll.has(k.id))));
  const catName = (id: string | null) => tr(categories.find((c) => c.id === id)?.name, locale);
  const q = (extra: Search) => ({ ...(sp.category ? { category: sp.category } : {}), ...(sp.style ? { style: sp.style } : {}), ...extra });
  const strip = (o: Record<string, string | undefined>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v)) as Record<string, string>;

  return (
    <>
      <PageIntro eyebrow={t("nav.portfolio")} title={t("portfolio.title")} intro={t("portfolio.intro")} />
      <section className="container-x pb-28">
        <div className="mb-12 flex flex-col gap-6 border-y border-line py-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow me-4 w-20">{t("collections.category")}</span>
            <Link href={{ pathname: "/portfolio", query: strip(q({ category: undefined })) }} className={chip(!sp.category)}>{t("collections.allCategories")}</Link>
            {cats.map((c) => (
              <Link key={c.id} href={{ pathname: "/portfolio", query: strip(q({ category: c.slug })) }} className={chip(sp.category === c.slug)} aria-current={sp.category === c.slug ? "true" : undefined}>
                {tr(c.name, locale)}
              </Link>
            ))}
          </div>
          {styles.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow me-4 w-20">{t("portfolio.style")}</span>
              <Link href={{ pathname: "/portfolio", query: strip(q({ style: undefined })) }} className={chip(!sp.style)}>{t("portfolio.allStyles")}</Link>
              {styles.map((s) => (
                <Link key={s} href={{ pathname: "/portfolio", query: strip(q({ style: s })) }} className={chip(sp.style === s)} aria-current={sp.style === s ? "true" : undefined}>
                  {t.has(`styles.${s}`) ? t(`styles.${s}`) : s}
                </Link>
              ))}
            </div>
          )}
        </div>
        {projects.length === 0 ? (
          <EmptyState title={t("portfolio.emptyTitle")} text={t("portfolio.emptyText")} action={<Link href="/portfolio" className="btn btn-outline">{t("collections.clear")}</Link>} />
        ) : (
          <div className="grid gap-x-8 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p, i) => (
              <Reveal key={p.id} delay={(i % 3) * 100} className={i % 3 === 1 ? "lg:mt-20" : ""}>
                <ProjectCard project={p} locale={locale} categoryName={catName(p.categoryId)} />
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
