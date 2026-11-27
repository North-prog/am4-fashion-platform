import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { listCollections, listModels, listPortfolio } from "@/server/services/content";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const [collections, models, projects] = await Promise.all([listCollections(), listModels(), listPortfolio()]);
  const paths = [
    "", "/collections", "/portfolio", "/about", "/contact", "/booking", "/studio",
    ...collections.map((c) => `/collections/${c.slug}`),
    ...models.map((m) => `/designs/${m.slug}`),
    ...projects.map((p) => `/portfolio/${p.slug}`),
  ];
  return paths.map((p) => ({
    url: `${base}/${routing.defaultLocale}${p}`,
    alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `${base}/${l}${p}`])) },
  }));
}
