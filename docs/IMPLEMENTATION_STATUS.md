# Implementation status

Release: **Phases 1–6: public site, accounts, design studio, orders, admin, commerce** (2026-11-27).
"Implemented" means it works end to end against the database in this code. "Architecture only" means
interfaces exist but nothing in the UI offers the feature, because no service or credentials exist.

## Implemented and tested

### Public site (Phase 1)
Brand system, home, collections (filters, search, sort), collection and design pages, portfolio with
before/after slider, about, contact, appointment requests, newsletter, SEO (canonical, hreflang, Open Graph,
sitemap, robots), English/Persian with RTL, health and API routes. Tested in the Phase 1 release
(`tests/e2e/smoke.cjs`).

### Accounts, studio, orders, admin, commerce (Phases 2–6)

| Feature | Notes |
| --- | --- |
| Registration, sign-in, sign-out | PBKDF2-SHA256 passwords (WebCrypto), 30-day HttpOnly session cookie, only a SHA-256 of the token is stored. Rate limited (sign-up 10/h per IP, sign-in 8 per 15 min per email). |
| Roles and permissions | customer, staff, admin, super_admin. Account pages need a session; admin needs staff; catalogue, pricing, stages and settings need admin. Every server action re-checks the role. The first owner is created through `ADMIN_EMAILS` only while no administrator exists. |
| Customer profile | Name, phone, country, preferred language, password change |
| Measurement profiles | Up to 20 per customer, metric/imperial input (stored in cm/kg), Persian digits accepted, range validation, change history, staff verification (reset when values change), rule-based EU size guide (clearly labelled, not AI) |
| Favourites | Heart button on design pages, favourites page |
| Design Studio | 5 steps: garment → fabric and colour (stock-aware, colour limited by fabric) → details (option groups by silhouette and category: neckline, collar, sleeves, length, skirt shape, trouser leg, construction, lining, embellishment) → measurements (profile or appointment) → review. Live SVG preview of silhouette, options, colour and fabric pattern. Live estimate, plus server-checked estimate and discount codes. Draft kept on the device for signed-out visitors. |
| Saved designs | Save / update from the studio (up to 50), reopen, delete |
| Order submission | Server re-validates every choice and recomputes the price; snapshot of design, measurements and estimate is stored with the order. Reference uploads (JPG/PNG/WebP/PDF, 1.5 MB, checked by file signature) stored privately in D1 and served only to the owner and staff. |
| Pricing engine | Base price + fabric (metres × price × allowance) + option prices + extra handwork (complexity × labour rate) + rush, then discount and shipping; making time from lead time, option days and complexity. All parameters editable in admin. |
| Order workflow | 16 stages (editable labels, notifications, custom production stages). Quotation → customer acceptance → payment → confirmed → production stages → shipped/delivered → completed; decline and customer cancellation (before payment). Confirming an order deducts its fabric from inventory once. |
| Notifications | In-account notifications for every customer-facing stage, quotation, payment and message; email through the configured provider (console by default). Staff are emailed about new orders, acceptances, payments, messages and reviews. |
| Order page (customer) | Progress bar, quotation acceptance, payment reference + receipt upload, messages with attachments, files, history, tracking, review after delivery |
| Payments | Manual payments (bank transfer / card-to-card / cash): customer reports a reference, staff confirm or reject; staff can also record payments and refunds. Deposit percentage per order. Instructions editable in admin. |
| Discount codes | Percent or fixed, date window, maximum uses, minimum order; validated on the server |
| Shipping | Pickup / domestic / international methods with prices; address required except for pickup; tracking number |
| Reviews and ratings | Customers review delivered orders; staff moderate; approved reviews and the average rating appear on design pages (first name only) |
| Admin | Dashboard KPIs, orders (search, filter, CSV export), order detail (status, quotation, payments, shipping, internal notes, messages, decline), customers (orders, measurements and verification, roles, deactivate, staff notes), inbox for contact and appointment requests, review moderation, catalogue (designs, categories, collections), fabrics and inventory (stock adjust, low-stock alerts, colours), studio options and measurement fields, pricing / payments / shipping / discounts, order stages, reports (payments and orders by month, by stage, top designs), basic settings |
| Persian / English | Every new screen is translated; RTL layout verified |

Test totals for this release: TypeScript clean, 14/14 unit tests, `next build` and `opennextjs-cloudflare build`
clean, and **25/25 checks** in the end-to-end order flow (`tests/e2e/flow.cjs`: owner and customer sign-up,
measurements, studio, save design, server estimate, order, quotation, acceptance, payment, confirmation and
fabric reservation, production stages, review, moderation, notifications, Persian RTL, reports, CSV access).

## Architecture only (needs a service or credentials)

| Item | State |
| --- | --- |
| Online card payments | `OnlinePaymentProvider` interface in `src/server/providers/payments.ts`; returns no provider. Needs a gateway account (e.g. Stripe, Zarinpal) and a webhook secret. |
| AI design assistance, AI size recommendation, virtual try-on | `AiProvider` interface in `src/server/providers/ai.ts`; returns no provider and no AI UI is shown. Needs a provider and API key. |
| Email delivery | Works with Resend when `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM` are set; not tested with a live key. |
| Large file storage | Uploads are stored in D1 (1.5 MB limit). Move to R2 when volumes grow. |

## Known limitations

* Live appointment calendar is not built; appointment requests are confirmed by email.
* Some automatic history messages (e.g. "Payment confirmed") are written in English in both languages.
* Images for designs are added as https URLs in admin; there is no image upload to storage yet.
