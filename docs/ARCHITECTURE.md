# Architecture

Living version: the shared architecture document in the project. This file is the copy that ships with the code.

## 1. Product architecture

One Next.js application with three front doors over a shared service layer:

* **Public brand site**: home, collections, designs, studio, portfolio, about, booking, contact
* **Customer account** (Phase 2): orders, measurement profiles, saved designs, favourites, appointments, invoices, messages
* **Staff dashboard** (Phase 4): orders, catalogue, customers, portfolio, appointments, content, settings

Everything the business changes (garment categories, options, measurement fields, workflow statuses,
prices, page copy, brand colours and fonts) is data in the database, so a new garment type never needs
a code change. External systems (payments, email, AI, carriers, file storage) sit behind adapters chosen
by configuration.

```
Browser ──► Cloudflare Worker (Next.js via OpenNext)
              ├─ React Server Components (reads)  ─┐
              ├─ Server Actions (forms)            ├─► services ─► Drizzle ─► D1
              ├─ /api/v1 route handlers            ┘        └─► provider adapters (email, payments, AI, storage)
              └─ middleware (locale routing)
```

## 2. Page structure and navigation

| Area | Route | Purpose | Status |
| --- | --- | --- | --- |
| Public | `/[locale]` | Home | Built |
| Public | `/[locale]/collections` | Collections + design browser (category filter, search, sort) | Built |
| Public | `/[locale]/collections/[slug]` | Collection detail, gallery, designs, other collections | Built |
| Public | `/[locale]/designs/[slug]` | Design detail, gallery, price, details, related, request | Built |
| Public | `/[locale]/studio` | Design Studio | Status page now; interactive studio Phase 3 |
| Public | `/[locale]/portfolio` | Projects filtered by category and style | Built |
| Public | `/[locale]/portfolio/[slug]` | Story, sketches, before/after, process, finished | Built |
| Public | `/[locale]/about` | Designer, brand story, philosophy, experience, workshop | Built |
| Public | `/[locale]/booking` | Appointment request (consultation, measurement, fitting) | Request built; calendar Phase 2/4 |
| Public | `/[locale]/contact` | Contact form, details, social, map, international note | Built |
| Account | `/[locale]/account/*` | Customer area | Phase 2 |
| Admin | `/[locale]/admin/*` | Staff dashboard | Phase 4 |

Locales: `en` (LTR) and `fa` (RTL), prefix always present. Primary nav: Collections, Design Studio,
Portfolio, The Designer, Contact, plus a "Book a consultation" button and language switcher.

## 3. User journeys

* **Guest discovers the brand**: Home → collection → design → portfolio → booking or contact.
* **Customer orders a custom garment** (full flow from Phase 2/3): choose design or start in Studio →
  customise with live preview and estimate → upload references → attach a measurement profile or book a
  measurement appointment → submit → receive quotation → accept and pay deposit → follow production →
  pay balance → shipping or pickup → review and invoice.
  *Today (Phase 1)*: "Request this design" opens a pre-filled custom-order enquiry.
* **Designer**: reviews requests, adds internal notes, prepares quotations, answers messages, publishes portfolio.
* **Production staff**: sees assigned orders with verified measurements; moves them through production statuses.
* **Administrator / Super administrator**: catalogue, pricing, workflow, availability, content, settings, staff roles, provider keys.

## 4. Feature breakdown

See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).

## 5. Database schema

Cloudflare D1 (SQLite) through Drizzle ORM. Translatable text is a JSON map keyed by locale
(`{"en": "...", "fa": "..."}`), so new languages need no migration. Money is integer minor units plus an
ISO currency code.

**Phase 1 tables (implemented):** `site_settings`, `content_blocks`, `categories` (tree via `parent_id`),
`collections`, `garment_models`, `portfolio_projects` (media with roles: sketch, before, after, process,
finished, video), `testimonials`, `contact_messages` (also stores appointment requests with `meta`),
`newsletter_subscribers`, `rate_limits`.

**Planned tables:**

| Domain | Tables |
| --- | --- |
| Identity | `users`, `sessions`, `accounts`, `verification_tokens`; role enum CUSTOMER, DESIGNER, PRODUCTION, ADMIN, SUPER_ADMIN |
| Customisation | `option_groups`, `options` (price delta, preview layer), `fabrics`, `colors`, `fabric_colors`, `model_fabrics` |
| Measurements | `measurement_fields` (per category, instructions, diagram), `measurement_profiles`, `measurement_values`, `measurement_revisions` |
| Designs | `saved_designs`, `favorites` |
| Orders | `orders` (design and measurement snapshots), `order_statuses` (admin-defined), `order_status_events`, `order_notes`, `order_messages`, `order_files`, `quotations`, `quotation_lines` |
| Pricing | `pricing_rules` (scope, conditions, effect), `discounts` |
| Payments & shipping | `payments` (DEPOSIT/BALANCE/FULL, manual proof), `invoices`, `shipping_methods`, `shipping_zones`, `shipments` |
| Appointments | `availability_rules`, `availability_exceptions`, `appointments` |
| Platform | `notifications`, `audit_logs`, `ai_requests`, `reviews` |

Private files (references, sketches, measurement photos) will live in a private R2 bucket and be served only
through short-lived signed URLs after an ownership/role check.

## 6. API architecture

* Reads: React Server Components → `src/server/services/*` → Drizzle → D1. Pages never query the DB directly.
* Writes: Server Actions (`src/server/actions.ts`) → Zod validation → rate limit → service → D1 → notification.
* REST: `/api/health`, `/api/v1/collections` today; later `/api/v1/{designs,orders,measurements,appointments,quotations,pricing/estimate,uploads/sign}` and `/api/v1/admin/*`, role-guarded.
* Webhooks: `/api/webhooks/:provider`, signature-verified per adapter.
* Adapters (`src/server/providers/*`): `EmailProvider` (console, Resend; built), `StorageProvider` (R2), `PaymentProvider` (manual transfer, Stripe, local gateways), `AiProvider`, `ShippingProvider`.
* Errors: `{ error: { code, message, fields } }`; form actions return per-field error codes translated on the client.

## 7. Component architecture

Server components by default; client components only for interaction (header/menu, language switcher,
gallery, before/after slider, forms, reveal animation). Sections receive localised data as props.
Theme tokens (`--color-*`, `--font-*`) are written onto `<html>` from `site_settings`, so brand colours
and fonts change without a rebuild.

## 8. Technology stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 15.5 App Router, React 19, TypeScript strict | SSR for SEO, Server Actions, one deployable unit |
| Hosting | Cloudflare Workers via `@opennextjs/cloudflare` | Cloudflare's supported Next.js path (Pages adapter deprecated) |
| Styling | Tailwind CSS 4 + CSS variable tokens | Configurable palette and fonts at runtime |
| Database | Cloudflare D1 + Drizzle ORM | Native to Workers, no external DB, SQL migrations |
| i18n | next-intl | Locale routing, ICU messages, RTL |
| Validation | Zod | Shared server-side schemas |
| Fonts | Fontsource (self-hosted) | No third-party font requests |
| Auth (Phase 2) | Better Auth or Auth.js with D1 adapter | Sessions in DB, roles |
| Storage (Phase 2) | Cloudflare R2 | Private bucket, signed URLs |
| Testing | Vitest, Playwright | Unit + workflow checks |

## 9. Development phases

1. **Brand and public site** — done (this release).
2. **Accounts and orders** — auth and roles, customer dashboard, measurement profiles with history, custom order requests with uploads, order timeline and messages.
3. **Design Studio** — data-driven option groups, layered SVG preview, price estimate, saved drafts, submit to order.
4. **Administration** — dashboard KPIs, order management, configurable workflow, pricing rules and quotations, catalogue/portfolio/content editors, availability and appointments, settings.
5. **Commerce and reach** — payment adapters (deposit/balance, manual verification), multi-currency, shipping and tracking, notifications, complete Persian content.
6. **Intelligence and polish** — AI assistant adapters (outputs labelled as conceptual previews), advanced preview tools, analytics, performance and security review.

## 10. Technical challenges

| Challenge | Mitigation |
| --- | --- |
| Live preview for any garment category | Layered SVG per model and option; fall back to reference images; labelled illustrative |
| Open-ended categories and options | Category tree, option groups and measurement fields are data |
| Automatic vs. bespoke pricing | Engine gives an itemised estimate; staff always confirm a quotation |
| Privacy of measurements and files | Private R2, signed URLs, ownership checks in services, role-scoped staff views, audit log |
| Persian/RTL | Logical CSS properties, `dir` per locale, Vazirmatn, `Intl` with `fa-IR` |
| Payments inside and outside Iran | Adapter interface + manual transfer verification from day one |
| Workers runtime limits | No `fs`/`sharp`; fetch-based providers; images served as uploaded (Cloudflare Images optional) |
| D1 limits (10 GB per DB, single-region writes) | Ample for this business; large media in R2, not D1 |
| AI expectations | AI images stored and shown as "conceptual preview"; staff review before use in an order |
