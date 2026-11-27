import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { SiteSettingsData } from "@/lib/types";
import { tr } from "@/lib/i18n-utils";
import { NewsletterForm } from "@/components/forms/newsletter-form";

const SOCIAL_LABEL: Record<string, string> = {
  instagram: "Instagram", pinterest: "Pinterest", tiktok: "TikTok", youtube: "YouTube", facebook: "Facebook",
  x: "X", linkedin: "LinkedIn", telegram: "Telegram", whatsapp: "WhatsApp",
};

export async function SiteFooter({ settings, locale }: { settings: SiteSettingsData; locale: string }) {
  const t = await getTranslations({ locale });
  const year = new Date().getFullYear();
  const name = tr(settings.brand.name, locale);
  return (
    <footer className="bg-ink text-paper">
      <div className="container-x grid gap-16 py-20 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="eyebrow !text-paper/60 mb-6">{t("home.newsletterTitle")}</p>
          <p className="display mb-8 max-w-md text-3xl md:text-4xl">{tr(settings.brand.tagline, locale)}</p>
          <NewsletterForm tone="light" />
        </div>
        <nav aria-label={t("footer.explore")} className="md:col-span-2 md:col-start-7">
          <p className="eyebrow !text-paper/60 mb-6">{t("footer.explore")}</p>
          <ul className="space-y-3 text-sm">
            {(["collections", "studio", "portfolio", "about"] as const).map((k) => (
              <li key={k}><Link href={`/${k}`} className="link-underline">{t(`nav.${k}`)}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="md:col-span-2">
          <p className="eyebrow !text-paper/60 mb-6">{t("footer.atelier")}</p>
          <ul className="space-y-3 text-sm">
            <li><Link href="/booking" className="link-underline">{t("nav.booking")}</Link></li>
            <li><Link href="/contact" className="link-underline">{t("nav.contact")}</Link></li>
            {settings.social.map((s) => (
              <li key={s.platform}><a href={s.url} target="_blank" rel="noopener noreferrer" className="link-underline">{SOCIAL_LABEL[s.platform] ?? s.platform}</a></li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-2">
          <p className="eyebrow !text-paper/60 mb-6">{t("footer.visit")}</p>
          <address className="space-y-3 text-sm not-italic text-paper/80">
            {tr(settings.contact.address, locale) && <p className="whitespace-pre-line">{tr(settings.contact.address, locale)}</p>}
            {settings.contact.email && <p><a href={`mailto:${settings.contact.email}`} className="link-underline">{settings.contact.email}</a></p>}
            {settings.contact.phone && <p dir="ltr" className="rtl:text-right"><a href={`tel:${settings.contact.phone.replace(/\s/g, "")}`} className="link-underline">{settings.contact.phone}</a></p>}
          </address>
        </div>
      </div>
      <div className="border-t border-paper/15">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-paper/60 md:flex-row md:justify-between">
          <p>© {year} {name}. {t("footer.rights")}</p>
          <p>{tr(settings.designer.name, locale)} — {tr(settings.designer.title, locale)}</p>
        </div>
      </div>
    </footer>
  );
}
