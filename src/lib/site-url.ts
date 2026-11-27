import { routing } from "@/i18n/routing";

/** Production address of the deployed Worker (`am4`). Override with the SITE_URL var for a custom domain. */
export const PRODUCTION_URL = "https://am4.northprog.workers.dev";

/**
 * Absolute base URL for canonical links, Open Graph, sitemap and robots.txt.
 * Order: SITE_URL (wrangler.jsonc vars / .dev.vars) → production URL in production builds → localhost in development.
 */
export function siteUrl(): string {
  const configured = process.env.SITE_URL?.trim();
  const fallback = process.env.NODE_ENV === "production" ? PRODUCTION_URL : "http://localhost:3000";
  return (configured || fallback).replace(/\/$/, "");
}

/**
 * Canonical + hreflang alternates for a page, e.g. pageAlternates("fa", "/collections").
 * Relative URLs are resolved against `metadataBase` (set from siteUrl() in the locale layout).
 */
export function pageAlternates(locale: string, path = "") {
  return {
    canonical: `/${locale}${path}`,
    languages: {
      ...Object.fromEntries(routing.locales.map((l) => [l, `/${l}${path}`])),
      "x-default": `/${routing.defaultLocale}${path}`,
    },
  };
}

