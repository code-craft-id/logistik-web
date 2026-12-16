# Load test (local only)

A repeatable check of how the busiest screens behave with a few years of data.
It runs **only against the local development database `logistik_web`** on your
own machine. Never point it at a shared, staging or production database.

## What it measures

`tests/load/load.load.ts` calls the same server functions the pages use and
times each one five times (median and max):

- Status Pengantaran as administrator and as a branch user: first page, page 200,
  search by receiver name (default 30 days and one year) and search by AWB number.
- Daftar AWB, Daftar Booking (first page and search), Form Entry AWB options and
  the customer search behind the new customer picker.
- Dashboard, Semua Status, Aging AR, Report COD, Rekap Manifest, Gross Profit
  per manifest and the inbound scan page.
- 20 branch users creating AWBs at the same time (10 each, automatic numbers):
  latency, throughput and that every AWB number is unique.
- 20 branch users opening Status Pengantaran at the same time.

Results are printed and written as JSON to `LOAD_RESULT`
(default `/tmp/load-result.json`).

## Running it

```bash
# 1. Local database with migrations and the normal fake seed
npx prisma migrate deploy
npm run db:seed

# 2. Synthetic volume (about 5 minutes for the defaults below)
psql "postgresql://postgres@127.0.0.1:5432/logistik_web" \
  -v tx=500000 -v customers=30000 -v bookings=50000 -v branches=50 -v days=730 \
  -f scripts/load-test/seed.sql

# 3. Measure
LOAD_RESULT=/tmp/load-result.json npm run test:load

# 4. Remove the synthetic rows again (about 10 minutes for 500k AWBs)
psql "postgresql://postgres@127.0.0.1:5432/logistik_web" -f scripts/load-test/clean.sql
```

`seed.sql` writes fake names only and tags every row (`LT…` branch codes, AWB
numbers and manifests, `LTB…` bookings, `LTI-…` invoices, `LT CUSTOMER …`).
The load test's own AWBs use DO number `LOADTEST-CREATE`. `clean.sql` removes
all of these in one transaction, refuses to run on any database other than
`logistik_web`, and briefly lifts the no-delete triggers on invoices and
receipts only for the `LTI-` rows. The seed data is never committed.

`npm run test:load` reads `DATABASE_URL` from `.env` and uses the same guard as
`npm run db:seed`, so it refuses anything but the local `logistik_web` database.

## Latest results

See `uji-beban.md` in the project files (2026-12-16) for the full before/after
table. In short, on 500k AWBs: Status Pengantaran went from 115–533 ms to
22–48 ms for an administrator, reports no longer cut rows silently, and the AWB
form no longer loads 1,000 customers up front.
