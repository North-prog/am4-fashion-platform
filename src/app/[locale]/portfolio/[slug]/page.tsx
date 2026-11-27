import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMeta } from "@/server/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-utils";
import type { MediaItem } from "@/lib/types";
import { getProject, listCategories, listPortfolio } from "@/server/services/content";
import { EditorialImage } from "@/components/brand/editorial-image";
import { Reveal } from "@/components/brand/reveal";
import { BeforeAfter } from "@/components/portfolio/before-after";
import { ProjectCard } from "@/components/portfolio/project-card";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await getProject(slug);
  if (!p) return {};
  return pageMeta(locale, `/portfolio/${slug}`, { title: tr(p.title, locale), description: tr(p.summary, locale) });
}

export default async function ProjectPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const project = await getProject(slug);
  if (!project) notFound();
  const t = await getTranslations();
  const [categories, all] = await Promise.all([listCategories(), listPortfolio()]);
  const category = categories.find((c) => c.id === project.categoryId);
  const media = project.media ?? [];
  const byRole = (r: MediaItem["role"]) => media.filter((m) => m.role === r);
  const before = byRole("before")[0];
  const after = byRole("after")[0];
  const sketches = byRole("sketch");
  const process = byRole("process");
  const finished = byRole("finished");
  const more = all.filter((p) => p.id !== project.id).slice(0, 3);
  const catName = (id: string | null) => tr(categories.find((c) => c.id === id)?.name, locale);

  const Grid = ({ title, items }: { title: string; items: MediaItem[] }) => items.length === 0 ? null : (
    <section className="container-x py-16">
      <h2 className="eyebrow mb-8">{title}</h2>
      <div className={`grid gap-4 ${items.length === 1 ? "md:grid-cols-1" : items.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
        {items.map((m, i) => (
          <Reveal key={i} delay={i * 100}>
            <EditorialImage media={m} locale={locale} className={items.length === 1 ? "aspect-[16/9]" : "aspect-[3/4]"} />
            {m.caption && <p className="mt-2 text-xs text-muted">{tr(m.caption, locale)}</p>}
          </Reveal>
        ))}
      </div>
    </section>
  );

  return (
    <article>
      <header className="container-x grid gap-10 pt-32 pb-16 md:grid-cols-12 md:items-end md:pt-40">
        <div className="md:col-span-6">
          <nav aria-label="Breadcrumb" className="eyebrow mb-8"><Link href="/portfolio" className="link-underline">{t("portfolio.title")}</Link>{category && <> / {tr(category.name, locale)}</>}</nav>
          <h1 className="display animate-rise text-6xl md:text-8xl">{tr(project.title, locale)}</h1>
          {project.summary && <p className="display mt-8 text-2xl text-muted">{tr(project.summary, locale)}</p>}
        </div>
        <dl className="grid grid-cols-2 gap-6 text-sm md:col-span-4 md:col-start-9">
          {project.client && <div><dt className="eyebrow mb-1">{t("portfolio.client")}</dt><dd>{tr(project.client, locale)}</dd></div>}
          {project.year && <div><dt className="eyebrow mb-1">{t("portfolio.year")}</dt><dd>{new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en", { useGrouping: false }).format(project.year)}</dd></div>}
          {project.styles.length > 0 && <div className="col-span-2"><dt className="eyebrow mb-1">{t("portfolio.style")}</dt><dd>{project.styles.map((s) => (t.has(`styles.${s}`) ? t(`styles.${s}`) : s)).join(", ")}</dd></div>}
        </dl>
      </header>

      <div className="container-x"><EditorialImage media={project.cover} locale={locale} priority className="aspect-[16/9]" imgClassName="animate-slow-zoom" /></div>

      {project.story && (
        <section className="container-x grid gap-8 py-20 md:grid-cols-12">
          <h2 className="eyebrow md:col-span-3">{t("portfolio.story")}</h2>
          <p className="display whitespace-pre-line text-2xl leading-relaxed md:col-span-8 md:text-3xl">{tr(project.story, locale)}</p>
        </section>
      )}

      <Grid title={t("portfolio.sketches")} items={sketches} />

      {before && after && (
        <section className="container-x py-16">
          <h2 className="eyebrow mb-8">{t("portfolio.beforeAfter")}</h2>
          <BeforeAfter before={before} after={after} locale={locale} labels={{ before: t("portfolio.before"), after: t("portfolio.after"), hint: t("portfolio.dragHint") }} />
        </section>
      )}

      <Grid title={t("portfolio.process")} items={process} />
      <Grid title={t("portfolio.finished")} items={finished} />

      <section className="container-x flex flex-col items-start gap-6 border-t border-line py-16 md:flex-row md:items-center md:justify-between">
        <p className="display text-3xl md:text-4xl">{t("home.process")}</p>
        <Link href="/booking" className="btn btn-solid">{t("common.bookConsultation")}</Link>
      </section>

      {more.length > 0 && (
        <section className="bg-surface py-20">
          <div className="container-x">
            <h2 className="display mb-12 text-4xl">{t("portfolio.more")}</h2>
            <div className="grid gap-10 md:grid-cols-3">
              {more.map((p) => <ProjectCard key={p.id} project={p} locale={locale} categoryName={catName(p.categoryId)} aspect="aspect-[4/3]" />)}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
