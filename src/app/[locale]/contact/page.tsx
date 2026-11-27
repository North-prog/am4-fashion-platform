import type { Metadata } from "next";
import { pageMeta } from "@/server/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { tr } from "@/lib/i18n-utils";
import { getModel, getSettings } from "@/server/services/content";
import { PageIntro } from "@/components/ui/page-intro";
import { ContactForm } from "@/components/forms/contact-form";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return pageMeta(locale, "/contact", { title: t("title"), description: t("intro") });
}

export default async function ContactPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ kind?: string; design?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("contact");
  const s = await getSettings();
  const design = sp.design ? await getModel(sp.design.slice(0, 120)) : undefined;
  const c = s.contact;
  const map = c.map;
  const bbox = map ? [map.lng - 0.01, map.lat - 0.006, map.lng + 0.01, map.lat + 0.006].join(",") : "";

  return (
    <>
      <PageIntro eyebrow={t("details")} title={t("title")} intro={t("intro")} />
      <section className="container-x grid gap-16 pb-24 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ContactForm defaultKind={sp.kind} defaultSubject={design ? tr(design.name, locale) : ""} />
        </div>
        <aside className="space-y-10 lg:col-span-4 lg:col-start-9">
          <dl className="space-y-6 text-sm">
            {c.email && <div><dt className="eyebrow mb-1">{t("email")}</dt><dd><a className="link-underline text-lg" href={`mailto:${c.email}`}>{c.email}</a></dd></div>}
            {c.phone && <div><dt className="eyebrow mb-1">{t("phone")}</dt><dd dir="ltr" className="rtl:text-right"><a className="link-underline text-lg" href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a></dd></div>}
            {c.whatsapp && <div><dt className="eyebrow mb-1">{t("whatsapp")}</dt><dd dir="ltr" className="rtl:text-right"><a className="link-underline text-lg" href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">{c.whatsapp}</a></dd></div>}
            {tr(c.address, locale) && <div><dt className="eyebrow mb-1">{t("address")}</dt><dd className="whitespace-pre-line">{tr(c.address, locale)}</dd></div>}
            {tr(c.hours, locale) && <div><dt className="eyebrow mb-1">{t("hours")}</dt><dd className="whitespace-pre-line">{tr(c.hours, locale)}</dd></div>}
          </dl>
          {tr(c.internationalNote, locale) && (
            <div className="border-s-2 border-accent bg-surface p-6">
              <p className="eyebrow mb-2">{t("international")}</p>
              <p className="text-sm">{tr(c.internationalNote, locale)}</p>
            </div>
          )}
          {s.social.length > 0 && (
            <div>
              <p className="eyebrow mb-3">{t("follow")}</p>
              <ul className="flex flex-wrap gap-4 text-sm">
                {s.social.map((l) => <li key={l.platform}><a href={l.url} target="_blank" rel="noopener noreferrer" className="link-underline capitalize">{l.platform}</a></li>)}
              </ul>
            </div>
          )}
        </aside>
      </section>
      {map && (
        <section aria-label={t("map")} className="border-t border-line">
          <iframe
            title={t("map")}
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${map.lat},${map.lng}`}
            className="h-[420px] w-full grayscale-[0.85] contrast-[0.95]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </section>
      )}
    </>
  );
}
