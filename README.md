# AM4 Fashion Platform

AM4 is a premium custom fashion and tailoring platform: brand website, designer portfolio, collections,
appointment requests and (in later phases) a design studio, customer accounts, order management
and an admin dashboard.

Built with **Next.js 15 (App Router) + TypeScript + Tailwind CSS 4**, running on **Cloudflare Workers**
through the official **OpenNext Cloudflare adapter**, with **Cloudflare D1** (SQLite) as the database
via **Drizzle ORM**. English and Persian (RTL) are included.

> **Current status: Phase 1 complete.** See [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md)
> for exactly what is implemented, what was tested, and what is planned. The full architecture
> (pages, journeys, schema, API, phases) is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## 1. Why Cloudflare Workers (and not Pages)?

Cloudflare no longer maintains its Next.js adapter for Pages (`@cloudflare/next-on-pages`).
Cloudflare's supported path for Next.js is **Workers + `@opennextjs/cloudflare`**. It gives the same
experience as Pages: connect a GitHub repository, every push builds and deploys, preview URLs per
branch, custom domains. The app runs server-side on the Workers runtime with `nodejs_compat`;
nothing relies on a long-running Node server, the filesystem, or `sharp`.

| | Value |
| --- | --- |
| Framework | Next.js 15.5 |
| Adapter | `@opennextjs/cloudflare` |
| Build command | `npx opennextjs-cloudflare build` |
| Deploy command | `npx opennextjs-cloudflare deploy` |
| Build output | `.open-next/` (worker: `.open-next/worker.js`, static assets: `.open-next/assets`) |
| Runtime config | `wrangler.jsonc` |
| Worker name | `am4` |
| Production URL | https://am4.northprog.workers.dev |
| Database | Cloudflare D1, binding `DB` |
| Node version (build) | 20 or newer (22 recommended) |

---

## 2. Requirements

* Node.js 20+ and npm
* A Cloudflare account (free plan is enough to start)
* Optional: a [Resend](https://resend.com) account for email notifications

---

## 3. Run it locally

```bash
npm install
cp .dev.vars.example .dev.vars        # local secrets/vars for Wrangler

# Create the local D1 database, apply the schema and load the demo content
npm run db:migrate:local
npm run db:seed:local

npm run dev                            # http://localhost:3000/en
```

`npm run dev` uses Next's dev server with Cloudflare bindings provided by Wrangler's local
emulator, so D1 works exactly as in production (data is stored under `.wrangler/`).

To run the real production bundle on the local Workers runtime:

```bash
npm run preview                        # builds with OpenNext, serves on http://localhost:8787
```

### Tests

```bash
npm run typecheck        # TypeScript
npm test                 # unit tests (validation, theme, i18n, money formatting)
npm run preview          # in one terminal
npm run test:e2e         # in another: browser checks of every page, form, filter and the mobile menu
npm run test:flow        # full order flow (needs ADMIN_EMAILS=owner@example.test in .dev.vars; local data only)
```

The end-to-end script needs Playwright's Chromium (`npx playwright install chromium` once).

---

## Upload this project to GitHub (Windows)

1. Extract the ZIP archive.
2. Open the `AM4-Fashion-Platform` folder.
3. Install Git for Windows if it is not already installed.
4. Right-click inside the folder and open PowerShell, then run:

```powershell
.\push-to-github.ps1
```

The script initializes the `main` branch, stages the project, creates the initial commit, and pushes to `https://github.com/North-prog/am4-fashion-platform.git`. GitHub may ask you to authenticate in a browser. Do not force-push if Git reports that the remote contains commits.

## 4. Deploy AM4 to Cloudflare Workers (step by step)

> **Production Worker:** `am4`, served at https://am4.northprog.workers.dev. The D1 database `am4-fashion-db` already exists and its id is set in `wrangler.jsonc`; do not recreate it.
>
> **Before the first public deployment:** replace contact details, business location and hours, designer biography, social links, and sample portfolio content in `scripts/seed-data.mjs` before running the remote seed. The brand name is already set to **AM4**.

### 4.1 Database

The production database `am4-fashion-db` is already created and bound as `DB` in `wrangler.jsonc`.
(For a brand-new environment you would run `npx wrangler d1 create <name>` and put the printed id in
`d1_databases[0].database_id`.) Apply the schema and, if you want the demo content, the seed:

```bash
npm run db:migrate:remote
npm run db:seed:remote      # optional demo content; skip for an empty site
```

### 4.2 Set variables and secrets

`SITE_URL` in `wrangler.jsonc` → `vars` is set to `https://am4.northprog.workers.dev`. It drives canonical
links, hreflang, Open Graph URLs, `sitemap.xml` and `robots.txt`. If you add a custom domain, change it there.
Locally, `.dev.vars` sets `SITE_URL=http://localhost:8787` so development links stay local.

Then add secrets (they are stored on the `am4` Worker):

**Owner account.** In Cloudflare → Workers & Pages → **am4** → Settings → Variables, add a text variable
`ADMIN_EMAILS` with your email address. Then register on the site with that address: it becomes the owner
(super admin). This only works while no administrator exists, so do it right after deploying. Further staff
and admins are promoted in **Admin → Customers**. `wrangler.jsonc` has `keep_vars: true`, so variables added in
the dashboard survive deploys.

```bash
npx wrangler secret put RATE_LIMIT_SALT      # any long random string
# Only if you use Resend for email:
npx wrangler secret put RESEND_API_KEY
```

and set `EMAIL_PROVIDER` to `"resend"` plus `EMAIL_FROM` / `NOTIFY_EMAIL` in `vars`.
All variables are documented in [`.env.example`](.env.example).

### 4.3a Deploy from GitHub (recommended: automatic deploys)

1. The code lives in `North-prog/am4-fashion-platform`.
2. Cloudflare Dashboard → **Workers & Pages** → **am4** → **Settings → Build** → connect the repository
   (or **Create** → **Import a repository** for a new Worker).
3. Build settings:
   * **Worker / project name:** `am4` (must match `name` in `wrangler.jsonc`, otherwise the build fails)
   * **Build command:** `npx opennextjs-cloudflare build`
   * **Deploy command:** `npx opennextjs-cloudflare deploy`
   * **Root directory:** `/`
   * Build variable: `NODE_VERSION` = `22` (optional, recommended)
4. Save and deploy. Every push to the production branch deploys; other branches get preview URLs
   (set **Non-production branch deploy command** to `npx opennextjs-cloudflare upload`).
5. Optional: **Settings → Domains & Routes** → add a custom domain, then update `SITE_URL`.

Database migrations are not run by the build. When an update adds a migration, run
`npm run db:migrate:remote` from your computer **before** pushing. Migrations only add tables, columns and
reference rows (`INSERT OR IGNORE`); they never delete or overwrite existing data. This release adds
`0001_accounts_studio_orders` and `0002_reference_data`.

### 4.3b Deploy from your computer

```bash
npm run deploy        # = opennextjs-cloudflare build && opennextjs-cloudflare deploy
```

### 4.4 Check the deployment

* https://am4.northprog.workers.dev/api/health → `{"ok":true,"db":"ok"}`
* https://am4.northprog.workers.dev/en and `/fa` render the site
* https://am4.northprog.workers.dev/sitemap.xml lists `https://am4.northprog.workers.dev/...` URLs
* Register with the `ADMIN_EMAILS` address and open `/en/admin`
* Submit the contact form; the message appears in D1 (and in Admin → Inbox):
  `npx wrangler d1 execute DB --remote --command "select name, email, kind, created_at from contact_messages order by created_at desc limit 5"`

---

## 5. External services

| Service | Needed for | Required? | How to configure |
| --- | --- | --- | --- |
| Cloudflare Workers | Hosting | Yes | Section 4 |
| Cloudflare D1 | All content and form submissions | Yes | `wrangler d1 create`, then `database_id` in `wrangler.jsonc` |
| Resend (or another email API) | Emailing staff when a contact or booking request arrives | No. Without it, requests are still saved and notifications are written to the Worker logs | `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM` |
| OpenStreetMap embed | Map on the contact page | No key needed | Coordinates in site settings (`contact.map`) |
| Cloudflare R2 | Large file storage | No. Uploads (1.5 MB max) are stored in D1 | Optional later |
| Online payment gateway | Card checkout | No. Manual payments (transfer / card-to-card / cash) work today | Implement `OnlinePaymentProvider` in `src/server/providers/payments.ts` |
| AI provider | Design assistant, AI sizing, virtual try-on | No. Not shown in the UI | Implement `AiProvider` in `src/server/providers/ai.ts` |

---

## 6. Editing content today

Phase 1 has no admin dashboard yet (it arrives in Phase 4). All business content is stored in the
database, not in the code:

* Brand, designer, contact details, social links, colours, fonts, currency → `site_settings` row
* Home and About page copy → `content_blocks` (`home`, `about`)
* Categories, collections, designs, portfolio projects, testimonials → their own tables

The easiest way to change it now is to edit `scripts/seed-data.mjs` and re-run
`npm run db:seed:remote` (it overwrites the demo rows by id). Example: to change the accent colour,
edit `settings.theme.colors.accent`; to use real photography, set `src` on any image to a public URL:

```js
cover: { src: "https://images.your-cdn.com/nocturne.jpg", alt: { en: "Nocturne gown", fa: "..." } }
```

Without `src`, an illustrated line-art placeholder is drawn, so the site never shows broken images.

### Fonts and colours

`settings.theme.fonts` accepts `cormorant`, `bodoni`, `playfair` (display), `manrope`, `inter` (body)
and `vazirmatn` (Persian). Colours must be hex values; anything else is ignored for safety.

### Adding a language

1. Add the code to `src/i18n/routing.ts` (`locales`, `localeDirection`, `localeLabel`).
2. Copy `src/i18n/messages/en.json` to `<code>.json` and translate it.
3. Add the language to content fields (`{"en": "...", "fa": "...", "<code>": "..."}`); missing
   translations fall back to English automatically.

---

## 7. Project structure

```
src/
  app/[locale]/            pages: home, collections, designs, portfolio, about, contact, booking, studio
  app/api/                 health check and public read API (/api/v1/collections)
  app/sitemap.ts, robots.ts
  components/brand/        logo, editorial image, line-art placeholders, reveal animation
  components/layout/       header, mobile menu, language switcher, footer
  components/catalog/      collection/design cards, gallery, price, filters
  components/portfolio/    project card, before/after slider
  components/forms/        contact, booking, newsletter forms
  i18n/                    routing, request config, messages (en, fa)
  lib/                     types, theme tokens, i18n helpers
  middleware.ts            locale detection and redirects
  server/db/               Drizzle schema and D1 client
  server/services/         data access (content, catalogue, portfolio)
  server/actions.ts        form handlers (validation, rate limiting, storage, notifications)
  server/providers/        email provider adapters
  server/validation/       Zod schemas
drizzle/migrations/        SQL migrations for D1
scripts/                   demo seed data and SQL generator
tests/unit, tests/e2e      Vitest unit tests, Playwright smoke test
wrangler.jsonc             Cloudflare Worker configuration
open-next.config.ts        OpenNext adapter configuration
```

## 8. Security notes

* All form input is validated server-side with Zod; errors are returned per field.
* Contact, booking and newsletter endpoints are rate limited per hashed IP (stored in D1) and have a
  honeypot field against bots. Raw IP addresses are never stored.
* Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`,
  `Permissions-Policy`) are set for every response.
* Theme values from the database are whitelisted (hex colours, known font keys) before reaching CSS.
* No secrets are committed: `.dev.vars` and `.env*` are git-ignored.
* Customer accounts, private measurement data and file uploads arrive in Phase 2 with
  authentication, role-based access and private storage (see the architecture doc).
