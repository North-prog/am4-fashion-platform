import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/bodoni-moda";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/manrope";
import "@fontsource-variable/inter";
import "@fontsource-variable/vazirmatn";
import { routing, localeDirection, type AppLocale } from "@/i18n/routing";
import { getSettings } from "@/server/services/content";
import { themeStyle } from "@/lib/theme";
import { tr } from "@/lib/i18n-utils";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

// Content is read from D1 on every request so edits appear immediately.
export const dynamic = "force-dynamic";

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f6f2ec" };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const s = await getSettings();
  const title = tr(s.seo.title, locale);
  const base = process.env.SITE_URL || "http://localhost:3000";
  return {
    metadataBase: new URL(base),
    title: { default: title, template: `%s — ${tr(s.brand.name, locale)}` },
    description: tr(s.seo.description, locale),
    alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}`])) },
    openGraph: { type: "website", siteName: tr(s.brand.name, locale), locale: locale === "fa" ? "fa_IR" : "en_US" },
  };
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const settings = await getSettings();
  const dir = localeDirection[locale as AppLocale];

  return (
    <html lang={locale} dir={dir} style={themeStyle(settings.theme)}>
      <body className="min-h-screen">
        <NextIntlClientProvider>
          <SiteHeader brandName={tr(settings.brand.name, locale)} monogram={settings.brand.monogram} logoUrl={settings.brand.logoUrl} />
          <main id="main">{children}</main>
          <SiteFooter settings={settings} locale={locale} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
