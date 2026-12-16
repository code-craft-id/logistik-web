# Logistics Management System

Next.js 16 App Router, strict TypeScript, Prisma/PostgreSQL, Better Auth and
Tailwind v4. Read `AGENTS.md`, `docs/PRD.md`, then `docs/ROADMAP.md`.
Deployment is self-hosted; CI/staging remain shared FND-02 work.

## Local setup

1. Use Node.js **24.15.0** (`.nvmrc`), not the shell's older default:

   ```sh
   nvm use
   npm ci
   ```

2. Copy `.env.example` to `.env` only if you do not already have local settings.
   Set development/test database URLs, `BETTER_AUTH_URL`, and a random
   `BETTER_AUTH_SECRET` of at least 32 characters (for example,
   `openssl rand -hex 32`). Never commit local credentials or session cookies.
3. Start local PostgreSQL major **18**. Development uses `logistik_web`; integration
   tests require the separate `logistik_web_test`. Do not reset existing databases.
4. Validate and generate without applying migrations:

   ```sh
   npx --no-install prisma validate
   npx --no-install prisma generate
   npm run check
   npm run build
   ```

Generated Prisma files are ignored; regenerate after installation/schema changes.
Read-only migration checks:

```sh
npx --no-install prisma migrate status
npx --no-install prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
```

Apply only reviewed migrations, through `node prisma/migrate-local.mjs` for
development or `node prisma/migrate-test.mjs` for tests. These commands **change
their target database**; they are not setup verification. No `db push`, reset or
rewriting applied SQL. Existing PLT-01 migrations and business rules still need
review; see `docs/decisions/PLT-01.md`.

## Tests and fake fixtures

- `npm run check`: lint, typecheck and database-free unit/UI tests.
- `npm run test:integration`: explicitly opt into PostgreSQL tests. They create,
  mutate and clean up their own fake identity fixtures and run schema/seed checks;
  this is **not read-only** and no longer only `SELECT 1`. Target guards require
  exact `logistik_web_test`, loopback, non-production and a target distinct from
  development. Never point this at shared or real data.
- `npm run db:seed`: guarded, development-only fake fixtures. Existing matching
  fixtures are preserved; collisions roll back. It does not provision credentials.
  `scripts/seed-direct.mjs` delegates to the same guarded seed.

CLI/integration configuration loads `.env`; process variables take precedence.
Local admin bootstrap scripts require an explicit local target/password and
separate privilege initialization. They are not production provisioning and
are never run automatically.

## Application routes and scope

Run `npm run dev`, then visit `http://localhost:3000`.

| Route | Current purpose |
| --- | --- |
| `/` | Public company-information placeholder for LMS sign-in; not indexed by search engines (`noindex`) and links to `/landing` |
| `/landing` | Public RED Logistik landing page: services, shipping steps, AWB tracking form and contact. Text and lists come from the landing content tables |
| `/konten-landing` | Hidden, administrators only: edit the landing text, contacts, links, services and shipping steps |
| `/login` | Username/password login |
| `/dashboard` | Protected existing dashboard preview; no live KPIs |
| `/group-user`, `/user-management`, `/hak-akses-menu` | Partial PLT-01 identity management with server permission checks |
| `/profile` | Own profile/password and session management |
| `/ui-examples` | Protected, explicitly synthetic shared UI examples |

The old presentation inventory retains `/` as its source dashboard identifier;
runtime navigation maps that destination to `/dashboard`. Other office/master
data and Dev 2/3 domain screens remain previews. Do not treat menu availability or
schema storage as approved workflows.

PLT-01 is **PARTIAL, acceptance BLOCKED**: D-03/D-04 organization/permission
evidence and review remain missing. Remaining Dev 1 work and verification are in
`docs/decisions/PLT-01.md`. No deployment or production readiness is claimed.

Pages/layouts remain Server Components; interactive boundaries are isolated.
Primitives live in `src/components/ui/`, shared compositions in
`src/components/patterns/`, and shared tokens only in `src/app/globals.css`.
Follow `DESIGN.md`; read the installed Next.js guides in
`node_modules/next/dist/docs/` before implementation.

## Landing content

`/landing` reads its text from PostgreSQL. The migration
`20261216000100_landing_content` creates three tables and fills them with the
current page text, so the page looks the same right after migrating.

| Table | What it holds |
| --- | --- |
| `landing_settings` | Exactly one row (`id = 1`): hero and section titles, contact text, address, phone, WhatsApp number (country code, no `+`), email, the rate/product/tracking links and the footer text |
| `landing_services` | One row per service: `name`, `slug` (the `#anchor`, unique among live rows), `summary`, `details` (text array, one bullet each), `icon` (`package`, `truck`, `container` or `globe`), `sort_order`, `is_active`, soft delete via `deleted_at` |
| `landing_steps` | One row per shipping step: `title`, `description`, `sort_order`, `is_active`, soft delete via `deleted_at` |

Only active, not deleted rows show, by `sort_order` then `id`. Administrators
(`system_admin:manage`) edit everything at `/konten-landing`, which is not in the
menu; other accounts get "not found". Each save writes an
`identity_audit_events` row (`LANDING_*` actions) and refreshes the cached page
at once. If the database cannot be read or the settings row is missing, the page
falls back to the built-in text in `src/features/landing/content.ts`.

### Search engines and sharing

- `SITE_URL` is the public address of the site (empty means `BETTER_AUTH_URL`).
  Set it before `next build`; it feeds the canonical link, `robots.txt`,
  `sitemap.xml`, Open Graph addresses and the JSON-LD `url`. Without either
  value the sitemap is empty and no canonical address is emitted.
- `/landing` is the one page in `sitemap.xml`. `robots.txt` allows it, blocks
  `/api/` and `/login`, and names the sitemap. `/` stays the LMS sign-in
  placeholder with `noindex, follow`, so it does not compete with the landing.
- `/landing` has a canonical link, Open Graph and Twitter card tags, and a share
  image built by `src/app/landing/opengraph-image.tsx` (1200 x 630).
- The page includes schema.org `LocalBusiness` JSON-LD built from
  `landing_settings` and the active `landing_services` (name, contact,
  address, services). `<` is escaped so stored text cannot break the script.
- `/landing/opengraph-image`, `/robots.txt` and `/sitemap.xml` are public paths
  in `src/lib/routes.ts`, so crawlers reach them without a session.
- The whole app now declares `lang="id"`.

## Branch WhatsApp gateway

Office > Perusahaan > WA Notifikasi now includes a branch setup inventory after
selecting a company. It requires `whatsapp_configuration:view` and applies the
current server branch scope. With a configured gateway, select a branch to view
live status. Administrators may connect, display QR and confirm logout.

The optional server-only `WHATSAPP_GATEWAY_URL` and `WHATSAPP_GATEWAY_API_KEY`
settings are documented in `.env.example`. Both can remain empty until the
separate Baileys project is available. Entering them enables gateway requests;
pairing requires explicit connection and a device scan. No message is sent by
the setup panel. No schema migration or Baileys package is required in LMS.
The Baileys project implements [gateway API v1](docs/decisions/WA-01-gateway-api.md).
