// Generates drizzle/seed.sql from scripts/seed-data.mjs. Idempotent (INSERT OR REPLACE).
import { writeFileSync, mkdirSync } from "node:fs";
import { settings, categories, collections, models, portfolio, testimonials, content } from "./seed-data.mjs";

const q = (v) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : typeof v === "boolean" ? (v ? "1" : "0") : `'${String(v).replace(/'/g, "''")}'`);
const j = (v) => (v === null || v === undefined ? "NULL" : q(JSON.stringify(v)));
const rows = [];
const ins = (table, obj) => {
  const cols = Object.keys(obj);
  rows.push(`INSERT OR REPLACE INTO ${table} (${cols.join(", ")}) VALUES (${cols.map((c) => obj[c]).join(", ")});`);
};

ins("site_settings", { id: q("site"), data: j(settings) });
for (const [key, data] of Object.entries(content)) ins("content_blocks", { id: q(`cb-${key}`), key: q(key), data: j(data) });
categories.forEach((c, i) => ins("categories", {
  id: q(c.id), slug: q(c.slug), parent_id: q(c.parent ?? null), name: j(c.name), image: j({ art: c.art, tone: c.tone, alt: c.name }),
  sort_order: i, is_active: 1, is_featured: q(Boolean(c.featured)),
}));
collections.forEach((c, i) => ins("collections", {
  id: q(c.id), slug: q(c.slug), title: j(c.title), subtitle: j(c.subtitle), description: j(c.description), season: q(c.season), year: q(c.year),
  cover: j(c.cover), gallery: j(c.gallery), is_featured: q(c.featured), is_published: 1, sort_order: i,
}));
models.forEach((m, i) => ins("garment_models", {
  id: q(m.id), slug: q(m.slug), category_id: q(m.cat), collection_id: q(m.col), name: j(m.name), summary: j(m.summary), description: j(m.description ?? null),
  details: j(m.details ?? null), images: j(m.images), price_type: q(m.priceType), base_price: q(m.price), currency: q("USD"), lead_time_weeks: q(m.weeks),
  complexity: q(m.complexity), is_customizable: 1, is_featured: q(m.featured), is_published: 1, sort_order: i,
  created_at: q(Math.floor(Date.now() / 1000) - i * 86400),
}));
portfolio.forEach((p, i) => ins("portfolio_projects", {
  id: q(p.id), slug: q(p.slug), category_id: q(p.cat), title: j(p.title), summary: j(p.summary), story: j(p.story ?? null), client: j(p.client ?? null),
  styles: j(p.styles), year: q(p.year), cover: j(p.cover), media: j(p.media), is_featured: q(p.featured), is_published: 1, sort_order: i,
}));
testimonials.forEach((t, i) => ins("testimonials", { id: q(t.id), author: j(t.author), location: j(t.location), quote: j(t.quote), rating: q(t.rating), is_published: 1, sort_order: i }));

mkdirSync("drizzle", { recursive: true });
writeFileSync("drizzle/seed.sql", rows.join("\n") + "\n");
console.log(`Wrote drizzle/seed.sql (${rows.length} statements)`);
