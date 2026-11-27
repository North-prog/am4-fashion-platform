# Implementation status

Release: **Phase 1 — brand and public site** (2026-11-27).
"Implemented" means it works end to end against the database in this code. "Planned" means it is designed
(see ARCHITECTURE.md) but **not built yet**; no planned feature is presented on the site as if it works.

## Implemented and tested

| Feature | Notes | How it was tested |
| --- | --- | --- |
| Cloudflare Workers build (OpenNext) | `npx opennextjs-cloudflare build` completes with no errors | Build run |
| Runs on the Workers runtime with D1 | Served by `wrangler dev` (workerd) with a migrated, seeded local D1 | All pages fetched on the local Workers runtime |
| Brand system | Colours and fonts from `site_settings.theme` as CSS variables; hex/font whitelist | Unit tests + visual check |
| Home | Hero, brand intro, featured collections, signature designs, designer, categories, portfolio, process, testimonials, CTA, newsletter (footer) | Visual check desktop/mobile, en/fa |
| Navigation | Desktop nav, full-screen mobile menu (Esc closes, scroll lock), skip link, active states | Browser test: opens, navigates, closes |
| Language switching | English / Persian, RTL layout, Persian font, localised numbers, keeps current page | Browser test |
| Collections | Collection grid, dynamic category filter (includes sub-categories), search (any language), 5 sort orders, empty state | Browser test (search, sort) + HTTP checks |
| Collection detail | Cover, gallery, designs in collection, other collections | HTTP + visual |
| Design detail | Gallery (buttons, thumbnails, arrow keys), price (fixed/from/on consultation), details, lead time, related designs | HTTP + visual |
| "Request this design" | Opens the contact form pre-set to *Custom order* with the design name as subject | Browser test |
| Portfolio | Category and style filters, empty state | Browser test + HTTP |
| Project page | Story, sketches, before/after comparison slider (mouse, touch, keyboard), process, finished, more projects | Browser test (keyboard) + visual |
| About | Designer, story, philosophy, experience timeline, workshop | Visual en/fa |
| Contact | Validated form (4 enquiry types incl. international), details, WhatsApp, social, OpenStreetMap embed | Browser test: errors shown, valid submit stored in D1 |
| Appointment requests | Consultation / measurement / fitting, studio or video, two preferred dates, time of day; stored in D1 | Browser test in Persian; row verified in D1 |
| Newsletter | Validated, de-duplicated by email | Browser test: invalid rejected, valid stored |
| Spam and abuse protection | Server-side Zod validation, honeypot, D1 rate limit per hashed IP (5/h contact and booking, 10/h newsletter) | Unit tests + rate-limit rows verified |
| Staff notifications | Email adapter: `console` (default, writes to logs) or Resend | Console path tested; **Resend needs your API key and was not tested with a live key** |
| SEO | Per-page titles/descriptions, hreflang alternates, dynamic `sitemap.xml`, `robots.txt` | HTTP checks |
| 404 handling | Localised not-found page with HTTP 404 | HTTP check |
| Health and API | `/api/health` (checks D1), `/api/v1/collections` | HTTP checks |
| Accessibility basics | Semantic landmarks, labelled controls, `aria-invalid`/`role=alert` errors, focus outlines, reduced-motion support | Manual review |
| Responsive | Mobile-first layouts, no horizontal overflow at 390 px | Browser test + screenshots |

Test totals for this release: TypeScript clean, 10/10 unit tests, 31/31 browser checks (`tests/e2e/smoke.cjs`).

## Needs configuration or external services

| Item | What you need to do |
| --- | --- |
| D1 database | `wrangler d1 create`, put the id in `wrangler.jsonc`, run migrations (README §4.1) |
| Email notifications | Optional Resend account + `RESEND_API_KEY`, `EMAIL_FROM`; otherwise requests are saved and only logged |
| Real business content | Demo brand name, contact details and copy are in `scripts/seed-data.mjs`; replace and re-seed |
| Photography | Images show line-art placeholders until you set `src` URLs (README §6) |
| Domain | `SITE_URL` var + custom domain in Cloudflare |

## Planned (not built yet)

| Phase | Features |
| --- | --- |
| 2 | Registration/login, roles, customer dashboard, measurement profiles (metric/imperial, history, staff verification, diagrams), custom order requests with file uploads (private R2), order timeline and messages, live appointment availability |
| 3 | Interactive Design Studio (category → model → fabric, colour, sleeves, neckline, length, variations), layered live preview, price estimate, saved drafts, favourites |
| 4 | Admin dashboard: KPIs, orders, configurable workflow statuses, quotations and pricing rules, catalogue/portfolio/content editors with image upload, customers, appointments, settings UI |
| 5 | Payment adapters (deposit/balance, manual verification), multi-currency display, shipping methods and tracking, email/in-app notifications, invoices |
| 6 | AI fashion assistant (configurable provider, conceptual previews), analytics, performance and security review |

Until Phase 4, content is edited through `scripts/seed-data.mjs` + `npm run db:seed:remote`.
