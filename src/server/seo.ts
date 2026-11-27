import "server-only";
import type { Metadata } from "next";
import { tr } from "@/lib/i18n-utils";
import { pageAlternates } from "@/lib/site-url";
import { getSettings } from "@/server/services/content";

/**
 * Per-page canonical URL, hreflang alternates and Open Graph data (including og:url).
 * Next.js replaces (not merges) `openGraph` per page, so the shared fields are repeated here.
 */
export async function pageMeta(locale: string, path: string, page: { title?: string; description?: string } = {}): Promise<Metadata> {
  const s = await getSettings();
  const title = page.title ?? tr(s.seo.title, locale);
  const description = page.description ?? tr(s.seo.description, locale);
  return {
    ...(page.title ? { title: page.title } : {}),
    description,
    alternates: pageAlternates(locale, path),
    openGraph: {
      type: "website",
      siteName: tr(s.brand.name, locale),
      locale: locale === "fa" ? "fa_IR" : "en_US",
      url: `/${locale}${path}`,
      title,
      description,
    },
  };
}
