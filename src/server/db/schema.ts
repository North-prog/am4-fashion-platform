import { sqliteTable, text, integer, real, blob, index, uniqueIndex, primaryKey } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import type { Localized, MediaItem, SiteSettingsData, PricingConfig, Address, DesignSnapshot, MeasurementSnapshot, PriceEstimate } from "@/lib/types";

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
  /** Fabric needed for one garment, used by the pricing engine. */
  fabricMeters: real("fabric_meters").notNull().default(2.5),
  /** Base shape for the studio preview. */
  silhouette: text("silhouette", { enum: ["dress", "top", "outerwear", "trousers", "skirt", "suit"] }).notNull().default("dress"),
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

/* ------------------------------------------------------------------ */
/* Phase 2+: accounts, measurements, studio, orders, commerce         */
/* ------------------------------------------------------------------ */

export const ROLES = ["customer", "staff", "admin", "super_admin"] as const;
export type Role = (typeof ROLES)[number];

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  phone: text("phone"),
  country: text("country"),
  locale: text("locale").notNull().default("en"),
  role: text("role", { enum: ROLES }).notNull().default("customer"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  staffNotes: text("staff_notes"),
  lastLoginAt: integer("last_login_at", { mode: "timestamp" }),
  ...timestamps,
}, (t) => [uniqueIndex("users_email_uq").on(t.email), index("users_role_idx").on(t.role)]);

/** Session id is the SHA-256 of the cookie token, so a leaked table cannot be replayed. */
export const sessions = sqliteTable("sessions", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  userAgent: text("user_agent"),
  ...timestamps,
}, (t) => [index("sessions_user_idx").on(t.userId)]);

/** Configurable measurement fields; `categoryIds` empty = applies to every category. */
export const measurementFields = sqliteTable("measurement_fields", {
  id: id(),
  key: text("key").notNull(),
  label: localized("label").notNull(),
  instructions: localized("instructions"),
  kind: text("kind", { enum: ["length", "weight"] }).notNull().default("length"),
  categoryIds: text("category_ids", { mode: "json" }).$type<string[]>().notNull().default([]),
  isRequired: integer("is_required", { mode: "boolean" }).notNull().default(false),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
}, (t) => [uniqueIndex("measurement_fields_key_uq").on(t.key)]);

/** Values are stored canonically in centimetres / kilograms, keyed by field key. Private to owner + staff. */
export const measurementProfiles = sqliteTable("measurement_profiles", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  unitSystem: text("unit_system", { enum: ["metric", "imperial"] }).notNull().default("metric"),
  values: text("values", { mode: "json" }).$type<Record<string, number>>().notNull(),
  notes: text("notes"),
  verifiedAt: integer("verified_at", { mode: "timestamp" }),
  verifiedBy: text("verified_by"),
  ...timestamps,
}, (t) => [index("measurement_profiles_user_idx").on(t.userId)]);

export const measurementRevisions = sqliteTable("measurement_revisions", {
  id: id(),
  profileId: text("profile_id").notNull().references(() => measurementProfiles.id, { onDelete: "cascade" }),
  values: text("values", { mode: "json" }).$type<Record<string, number>>().notNull(),
  changedBy: text("changed_by").notNull(),
  ...timestamps,
}, (t) => [index("measurement_revisions_profile_idx").on(t.profileId)]);

export const favorites = sqliteTable("favorites", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  modelId: text("model_id").notNull().references(() => garmentModels.id, { onDelete: "cascade" }),
  ...timestamps,
}, (t) => [primaryKey({ columns: [t.userId, t.modelId] })]);

export const colors = sqliteTable("colors", {
  id: id(),
  name: localized("name").notNull(),
  hex: text("hex").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const FABRIC_PATTERNS = ["solid", "stripe", "check", "herringbone", "floral", "jacquard", "dots"] as const;

/** Fabrics with inventory (metres in stock) and price per metre. */
export const fabrics = sqliteTable("fabrics", {
  id: id(),
  slug: text("slug").notNull(),
  name: localized("name").notNull(),
  description: localized("description"),
  material: text("material").notNull(),
  composition: text("composition"),
  pattern: text("pattern", { enum: FABRIC_PATTERNS }).notNull().default("solid"),
  weight: text("weight"),
  pricePerMeter: integer("price_per_meter").notNull(),
  stockMeters: real("stock_meters").notNull().default(0),
  lowStockMeters: real("low_stock_meters").notNull().default(5),
  colorIds: text("color_ids", { mode: "json" }).$type<string[]>().notNull().default([]),
  categoryIds: text("category_ids", { mode: "json" }).$type<string[]>().notNull().default([]),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
}, (t) => [uniqueIndex("fabrics_slug_uq").on(t.slug)]);

/** Customisation groups (collar, sleeves, length...) shown in the studio for matching categories. */
export const optionGroups = sqliteTable("option_groups", {
  id: id(),
  key: text("key").notNull(),
  name: localized("name").notNull(),
  help: localized("help"),
  /** Which preview layer this group drives: sleeves | neckline | length | fit | collar | detail */
  previewSlot: text("preview_slot"),
  categoryIds: text("category_ids", { mode: "json" }).$type<string[]>().notNull().default([]),
  silhouettes: text("silhouettes", { mode: "json" }).$type<string[]>().notNull().default([]),
  isRequired: integer("is_required", { mode: "boolean" }).notNull().default(true),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
}, (t) => [uniqueIndex("option_groups_key_uq").on(t.key)]);

export const options = sqliteTable("options", {
  id: id(),
  groupId: text("group_id").notNull().references(() => optionGroups.id, { onDelete: "cascade" }),
  key: text("key").notNull(),
  name: localized("name").notNull(),
  priceDelta: integer("price_delta").notNull().default(0),
  complexityDelta: integer("complexity_delta").notNull().default(0),
  leadTimeDays: integer("lead_time_days").notNull().default(0),
  /** Value passed to the preview for this option's slot, e.g. "long" for sleeves. */
  previewValue: text("preview_value"),
  isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
}, (t) => [index("options_group_idx").on(t.groupId)]);

/** Private uploads (reference images, sketches, payment proofs). Served only through an authorised route. */
export const files = sqliteTable("files", {
  id: id(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  orderId: text("order_id"),
  designId: text("design_id"),
  purpose: text("purpose", { enum: ["reference", "sketch", "payment_proof", "staff"] }).notNull().default("reference"),
  filename: text("filename").notNull(),
  contentType: text("content_type").notNull(),
  size: integer("size").notNull(),
  data: blob("data", { mode: "buffer" }).notNull(),
  ...timestamps,
}, (t) => [index("files_owner_idx").on(t.ownerId), index("files_order_idx").on(t.orderId), index("files_design_idx").on(t.designId)]);

export const savedDesigns = sqliteTable("saved_designs", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  modelId: text("model_id").notNull().references(() => garmentModels.id),
  name: text("name").notNull(),
  fabricId: text("fabric_id"),
  colorId: text("color_id"),
  /** groupKey -> optionKey */
  selections: text("selections", { mode: "json" }).$type<Record<string, string>>().notNull().default({}),
  measurementProfileId: text("measurement_profile_id"),
  notes: text("notes"),
  rush: integer("rush", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
}, (t) => [index("saved_designs_user_idx").on(t.userId)]);

/** Admin-defined workflow / production stages. System keys drive automatic transitions. */
export const orderStatuses = sqliteTable("order_statuses", {
  key: text("key").primaryKey(),
  label: localized("label").notNull(),
  description: localized("description"),
  phase: text("phase", { enum: ["intake", "quote", "payment", "production", "delivery", "closed"] }).notNull(),
  notifyCustomer: integer("notify_customer", { mode: "boolean" }).notNull().default(true),
  isTerminal: integer("is_terminal", { mode: "boolean" }).notNull().default(false),
  isSystem: integer("is_system", { mode: "boolean" }).notNull().default(false),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const shippingMethods = sqliteTable("shipping_methods", {
  id: id(),
  name: localized("name").notNull(),
  kind: text("kind", { enum: ["pickup", "domestic", "international"] }).notNull(),
  price: integer("price").notNull().default(0),
  estimatedDays: text("estimated_days"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const discountCodes = sqliteTable("discount_codes", {
  code: text("code").primaryKey(),
  description: text("description"),
  type: text("type", { enum: ["percent", "fixed"] }).notNull(),
  value: integer("value").notNull(),
  minSubtotal: integer("min_subtotal").notNull().default(0),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
  startsAt: integer("starts_at", { mode: "timestamp" }),
  endsAt: integer("ends_at", { mode: "timestamp" }),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
});

export const orders = sqliteTable("orders", {
  id: id(),
  number: text("number").notNull(),
  userId: text("user_id").notNull().references(() => users.id),
  statusKey: text("status_key").notNull().references(() => orderStatuses.key),
  modelId: text("model_id").references(() => garmentModels.id),
  designId: text("design_id"),
  design: text("design", { mode: "json" }).$type<DesignSnapshot>().notNull(),
  measurements: text("measurements", { mode: "json" }).$type<MeasurementSnapshot>(),
  estimate: text("estimate", { mode: "json" }).$type<PriceEstimate>().notNull(),
  currency: text("currency").notNull(),
  rush: integer("rush", { mode: "boolean" }).notNull().default(false),
  discountCode: text("discount_code"),
  discountAmount: integer("discount_amount").notNull().default(0),
  shippingMethodId: text("shipping_method_id"),
  shippingAmount: integer("shipping_amount").notNull().default(0),
  shippingAddress: text("shipping_address", { mode: "json" }).$type<Address>(),
  /** Set by staff when quoting; becomes the amount payable. */
  quotedTotal: integer("quoted_total"),
  quoteNote: text("quote_note"),
  quotedAt: integer("quoted_at", { mode: "timestamp" }),
  depositPercent: integer("deposit_percent").notNull().default(50),
  amountPaid: integer("amount_paid").notNull().default(0),
  estimatedWeeks: integer("estimated_weeks"),
  dueDate: text("due_date"),
  customerNote: text("customer_note"),
  trackingCarrier: text("tracking_carrier"),
  trackingNumber: text("tracking_number"),
  rejectionReason: text("rejection_reason"),
  ...timestamps,
}, (t) => [uniqueIndex("orders_number_uq").on(t.number), index("orders_user_idx").on(t.userId), index("orders_status_idx").on(t.statusKey)]);

export const orderEvents = sqliteTable("order_events", {
  id: id(),
  orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  statusKey: text("status_key"),
  kind: text("kind", { enum: ["status", "note", "quote", "payment", "shipping", "system"] }).notNull(),
  message: text("message"),
  actorId: text("actor_id"),
  /** Internal staff notes are hidden from the customer. */
  isInternal: integer("is_internal", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
}, (t) => [index("order_events_order_idx").on(t.orderId)]);

export const orderMessages = sqliteTable("order_messages", {
  id: id(),
  orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  authorId: text("author_id").notNull(),
  fromStaff: integer("from_staff", { mode: "boolean" }).notNull().default(false),
  body: text("body").notNull(),
  ...timestamps,
}, (t) => [index("order_messages_order_idx").on(t.orderId)]);

export const payments = sqliteTable("payments", {
  id: id(),
  orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  kind: text("kind", { enum: ["deposit", "balance", "full", "refund"] }).notNull(),
  amount: integer("amount").notNull(),
  currency: text("currency").notNull(),
  status: text("status", { enum: ["pending", "confirmed", "rejected"] }).notNull().default("pending"),
  reference: text("reference"),
  proofFileId: text("proof_file_id"),
  providerData: text("provider_data", { mode: "json" }).$type<Record<string, unknown>>(),
  reviewedBy: text("reviewed_by"),
  reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
  ...timestamps,
}, (t) => [index("payments_order_idx").on(t.orderId), index("payments_status_idx").on(t.status)]);

export const reviews = sqliteTable("reviews", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  orderId: text("order_id"),
  modelId: text("model_id"),
  rating: integer("rating").notNull(),
  title: text("title"),
  body: text("body").notNull(),
  locale: text("locale").notNull().default("en"),
  status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
  ...timestamps,
}, (t) => [index("reviews_model_idx").on(t.modelId), index("reviews_status_idx").on(t.status)]);

export const notifications = sqliteTable("notifications", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  orderId: text("order_id"),
  title: text("title").notNull(),
  body: text("body"),
  href: text("href"),
  readAt: integer("read_at", { mode: "timestamp" }),
  ...timestamps,
}, (t) => [index("notifications_user_idx").on(t.userId)]);

/** Generic key/value configuration (e.g. "pricing"). */
export const appConfig = sqliteTable("app_config", {
  key: text("key").primaryKey(),
  data: text("data", { mode: "json" }).$type<PricingConfig | Record<string, unknown>>().notNull(),
  ...timestamps,
});
