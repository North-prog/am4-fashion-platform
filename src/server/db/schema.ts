import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import type { Localized, MediaItem, SiteSettingsData } from "@/lib/types";

/**
 * Phase 1 schema (Cloudflare D1 / SQLite).
 * Translatable text is stored as JSON maps keyed by locale, e.g. {"en": "...", "fa": "..."},
 * so new languages need no migration. Money is stored in minor units (integer) + currency code.
 * Tables for accounts, measurements, orders, pricing, payments and appointments are added in
 * later phases (see docs/ARCHITECTURE.md).
 */

const id = () => text("id").primaryKey();
const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
};
const localized = (name: string) => text(name, { mode: "json" }).$type<Localized>();
const media = (name: string) => text(name, { mode: "json" }).$type<MediaItem[]>();

/** Singleton row (id = "site"): brand, contact, theme tokens, locales, currency, SEO. */
export const siteSettings = sqliteTable("site_settings", {
  id: id(),
  data: text("data", { mode: "json" }).$type<SiteSettingsData>().notNull(),
  ...timestamps,
});

/** Editable copy for page sections (home hero, about story, process steps...). */
export const contentBlocks = sqliteTable("content_blocks", {
  id: id(),
  key: text("key").notNull(),
  data: text("data", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
  ...timestamps,
}, (t) => [uniqueIndex("content_blocks_key_uq").on(t.key)]);

/** Garment categories as a tree: any garment type, added as data. */
export const categories = sqliteTable("categories", {
  id: id(),
  slug: text("slug").notNull(),
  parentId: text("parent_id"),
  name: localized("name").notNull(),
  description: localized("description"),
  image: text("image", { mode: "json" }).$type<MediaItem>(),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
}, (t) => [uniqueIndex("categories_slug_uq").on(t.slug)]);

export const collections = sqliteTable("collections", {
  id: id(),
  slug: text("slug").notNull(),
  title: localized("title").notNull(),
  subtitle: localized("subtitle"),
  description: localized("description"),
  season: text("season"),
  year: integer("year"),
  cover: text("cover", { mode: "json" }).$type<MediaItem>(),
  gallery: media("gallery"),
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  isPublished: integer("is_published", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
}, (t) => [uniqueIndex("collections_slug_uq").on(t.slug)]);

/** A base design customers can order or customise. */
export const garmentModels = sqliteTable("garment_models", {
  id: id(),
  slug: text("slug").notNull(),
  categoryId: text("category_id").notNull().references(() => categories.id),
  collectionId: text("collection_id").references(() => collections.id),
  name: localized("name").notNull(),
  summary: localized("summary"),
  description: localized("description"),
  details: text("details", { mode: "json" }).$type<Localized[]>(),
  images: media("images"),
  priceType: text("price_type", { enum: ["fixed", "from", "quote"] }).notNull().default("from"),
  basePrice: integer("base_price"),
  currency: text("currency").notNull().default("USD"),
  leadTimeWeeks: integer("lead_time_weeks"),
  complexity: integer("complexity").notNull().default(2),
  isCustomizable: integer("is_customizable", { mode: "boolean" }).notNull().default(true),
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  isPublished: integer("is_published", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
}, (t) => [
  uniqueIndex("garment_models_slug_uq").on(t.slug),
  index("garment_models_category_idx").on(t.categoryId),
  index("garment_models_collection_idx").on(t.collectionId),
]);

export const portfolioProjects = sqliteTable("portfolio_projects", {
  id: id(),
  slug: text("slug").notNull(),
  categoryId: text("category_id").references(() => categories.id),
  title: localized("title").notNull(),
  summary: localized("summary"),
  story: localized("story"),
  client: localized("client"),
  styles: text("styles", { mode: "json" }).$type<string[]>().notNull().default([]),
  year: integer("year"),
  cover: text("cover", { mode: "json" }).$type<MediaItem>(),
  /** Media items carry a role: sketch | before | after | process | finished | video */
  media: media("media"),
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  isPublished: integer("is_published", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
}, (t) => [uniqueIndex("portfolio_slug_uq").on(t.slug)]);

export const testimonials = sqliteTable("testimonials", {
  id: id(),
  author: localized("author").notNull(),
  location: localized("location"),
  quote: localized("quote").notNull(),
  rating: integer("rating"),
  isPublished: integer("is_published", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const contactMessages = sqliteTable("contact_messages", {
  id: id(),
  kind: text("kind", { enum: ["general", "custom_order", "international", "press", "consultation"] }).notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  country: text("country"),
  subject: text("subject"),
  message: text("message").notNull(),
  locale: text("locale").notNull(),
  /** Consultation requests: { appointmentType, mode, preferredDates[], timeOfDay } */
  meta: text("meta", { mode: "json" }).$type<Record<string, unknown>>(),
  status: text("status", { enum: ["new", "read", "replied", "archived"] }).notNull().default("new"),
  ipHash: text("ip_hash"),
  ...timestamps,
}, (t) => [index("contact_messages_kind_idx").on(t.kind), index("contact_messages_status_idx").on(t.status)]);

export const newsletterSubscribers = sqliteTable("newsletter_subscribers", {
  id: id(),
  email: text("email").notNull(),
  locale: text("locale").notNull(),
  status: text("status", { enum: ["subscribed", "unsubscribed"] }).notNull().default("subscribed"),
  ...timestamps,
}, (t) => [uniqueIndex("newsletter_email_uq").on(t.email)]);

/** Fixed-window rate limiting for public form endpoints. */
export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  windowStart: integer("window_start").notNull(),
});
