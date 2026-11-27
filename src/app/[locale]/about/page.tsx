import type { Metadata } from "next";
import { pageMeta } from "@/server/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-utils";
import type { AboutContent } from "@/lib/content-types";
import { getContentBlock, getSettings } from "@/server/services/content";
import { EditorialImage } from "@/components/brand/editorial-image";
import { Reveal } from "@/components/brand/reveal";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const s = await getSettings();
  return pageMeta(locale, "/about", { title: tr(s.designer.name, locale), description: tr(s.designer.title, locale) });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const [settings, c] = await Promise.all([getSettings(), getContentBlock<AboutContent>("about")]);
  const L = (v: Parameters<typeof tr>[0]) => tr(v, locale);
  if (!c) {
    return <section className="container-x pt-40 pb-24"><h1 className="display text-6xl">{t("about.title")}</h1></section>;
  }
  return (
    <>
      <section className="container-x grid gap-12 pt-32 pb-20 md:grid-cols-12 md:items-end md:pt-44">
        <div className="md:col-span-6">
          <p className="eyebrow animate-rise mb-6">{L(c.hero.eyebrow)}</p>
          <h1 className="display animate-rise text-6xl md:text-8xl" style={{ animationDelay: "100ms" }}>{L(c.hero.title)}</h1>
          <p className="animate-rise mt-8 max-w-lg text-lg text-muted" style={{ animationDelay: "200ms" }}>{L(c.hero.intro)}</p>
          <p className="display mt-10 text-2xl">{L(settings.designer.name)}<span className="block font-sans text-sm text-muted">{L(settings.designer.title)}</span></p>
        </div>
        <div className="md:col-span-5 md:col-start-8">
          <EditorialImage media={c.hero.image} locale={locale} priority className="aspect-[4/5]" />
        </div>
      </section>

      <section className="border-t border-line py-20 md:py-28">
        <div className="container-x grid gap-10 md:grid-cols-12">
          <h2 className="eyebrow md:col-span-3">{t("about.story")}</h2>
          <div className="space-y-6 md:col-span-7">
            <p className="display text-3xl md:text-4xl">{L(c.story.title)}</p>
            {c.story.body.map((p, i) => <Reveal key={i}><p className="text-muted md:text-lg">{L(p)}</p></Reveal>)}
          </div>
        </div>
      </section>

      <section className="bg-ink py-24 text-paper md:py-32">
        <div className="container-x">
          <p className="eyebrow !text-paper/60 mb-10">{t("about.philosophy")}</p>
          <blockquote className="display max-w-5xl text-4xl leading-tight md:text-6xl">{locale === "fa" ? "«" : "“"}{L(c.philosophy.quote)}{locale === "fa" ? "»" : "”"}</blockquote>
          <ul className="mt-20 grid gap-12 md:grid-cols-3">
            {c.philosophy.principles.map((p, i) => (
              <li key={i}><Reveal delay={i * 120}>
                <h3 className="display mb-4 text-2xl">{L(p.title)}</h3>
                <p className="text-sm leading-relaxed text-paper/70">{L(p.body)}</p>
              </Reveal></li>
            ))}
          </ul>
        </div>
      </section>

      {c.experience.length > 0 && (
        <section className="py-20 md:py-28">
          <div className="container-x grid gap-10 md:grid-cols-12">
            <h2 className="eyebrow md:col-span-3">{t("about.experience")}</h2>
            <ol className="divide-y divide-line border-y border-line md:col-span-8">
              {c.experience.map((e, i) => (
                <li key={i} className="grid gap-2 py-6 md:grid-cols-[8rem_1fr] md:gap-8">
                  <span className="display text-2xl text-accent">{new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en", { useGrouping: false }).format(Number(e.year)) || e.year}</span>
                  <div><p className="text-lg">{L(e.title)}</p>{e.body && <p className="mt-1 text-sm text-muted">{L(e.body)}</p>}</div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="bg-surface py-20 md:py-28">
        <div className="container-x">
          <div className="mb-12 grid gap-8 md:grid-cols-12">
            <h2 className="eyebrow md:col-span-3">{t("about.workshop")}</h2>
            <div className="md:col-span-7">
              <p className="display mb-6 text-3xl md:text-4xl">{L(c.workshop.title)}</p>
              <p className="text-muted md:text-lg">{L(c.workshop.body)}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {c.workshop.images.map((m, i) => (
              <Reveal key={i} delay={i * 100} className={i === 1 ? "md:mt-16" : ""}>
                <EditorialImage media={m} locale={locale} className="aspect-[3/4]" />
              </Reveal>
            ))}
          </div>
          <div className="mt-16 flex flex-wrap gap-4">
            <Link href="/booking" className="btn btn-solid">{t("common.bookConsultation")}</Link>
            <Link href="/portfolio" className="btn btn-outline">{t("nav.portfolio")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
