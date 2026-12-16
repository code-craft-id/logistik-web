-- Synthetic load-test data for the LOCAL development database (logistik_web) only.
-- Fake names, no personal data. Run after `prisma migrate deploy` and `prisma db seed`
-- (it reuses the seeded office, services, cost types and couriers).
-- Volume is set with psql variables, e.g.:
--   psql "postgresql://postgres@127.0.0.1:5432/logistik_web" -v tx=500000 -v customers=30000 -v bookings=50000 -f scripts/load-test/seed.sql
-- Rows are tagged LT- so they can be removed with scripts/load-test/clean.sql.
\set ON_ERROR_STOP on
\if :{?tx} \else \set tx 500000 \endif
\if :{?customers} \else \set customers 30000 \endif
\if :{?bookings} \else \set bookings 50000 \endif
\if :{?branches} \else \set branches 50 \endif
\if :{?days} \else \set days 730 \endif

SELECT setseed(0.42);
BEGIN;

INSERT INTO branches (office_id, code, name, city, status, updated_at)
SELECT (SELECT min(id) FROM offices), 'LT' || lpad(g::text, 3, '0'), 'LT CABANG ' || g, 'KOTA ' || g, 'ACTIVE', now()
FROM generate_series(1, :branches) g;

CREATE TEMP TABLE lt_branch AS
SELECT row_number() OVER (ORDER BY id) AS n, id FROM branches WHERE code LIKE 'LT%';
CREATE UNIQUE INDEX ON lt_branch (n);

INSERT INTO customers (name, branch_id, updated_at)
SELECT 'LT CUSTOMER ' || lpad(g::text, 6, '0') || ' ' || md5(g::text)::varchar(6),
       (SELECT id FROM lt_branch WHERE n = 1 + g % :branches), now()
FROM generate_series(1, :customers) g;

CREATE TEMP TABLE lt_customer AS
SELECT row_number() OVER (ORDER BY id) AS n, id, branch_id FROM customers WHERE name LIKE 'LT CUSTOMER %';
CREATE UNIQUE INDEX ON lt_customer (n);
ANALYZE lt_branch;
ANALYZE lt_customer;

INSERT INTO bookings (booking_no, booking_date, branch_id, customer_id, sender_name, receiver_name,
                      destination, koli, kilo, biaya, status, updated_at)
SELECT 'LTB' || lpad(g::text, 8, '0'),
       now() - (random() * :days || ' days')::interval,
       (SELECT id FROM lt_branch WHERE n = 1 + g % :branches),
       (SELECT id FROM lt_customer WHERE n = 1 + g % :customers),
       'Pengirim ' || md5(g::text)::varchar(8), 'Penerima ' || md5((g * 7)::text)::varchar(8),
       'KOTA ' || (g % 97), 1 + g % 5, (1 + g % 40)::numeric, (10000 + (g % 50) * 1000)::numeric,
       (ARRAY['WAITING TO PICKUP','PROGRESS PICKUP','SUCCESS PICKUP','RECEIVE AT WAREHOUSE','CANCEL PICKUP'])[1 + g % 5],
       now()
FROM generate_series(1, :bookings) g;

-- AWBs: spread over :days days, between LT branches, mostly delivered.
INSERT INTO transactions (awb_no, transaction_date, do_no, sender_name, receiver_name,
                          origin_branch_id, destination_branch_id, koli, kilo, volume, biaya,
                          status, customer_id, cost_type_id, delivery_service_id,
                          cod_value, cod_fee, created_at, updated_at)
SELECT 'LT' || lpad(g::text, 10, '0'),
       d,
       CASE WHEN g % 3 = 0 THEN 'DO-' || md5(g::text)::varchar(10) END,
       'Pengirim ' || md5(g::text)::varchar(8), 'Penerima ' || md5((g * 7)::text)::varchar(8),
       o.id, (SELECT id FROM lt_branch WHERE n = 1 + (o.n + 1 + g % 7) % :branches),
       1 + g % 5, (1 + g % 40)::numeric, ((g % 9) / 10.0)::numeric(10,3), (15000 + (g % 80) * 2500)::numeric,
       CASE WHEN d > now() - interval '3 days' THEN (ARRAY['Open','In Transit'])[1 + g % 2]
            WHEN g % 50 = 0 THEN 'Returned'
            ELSE 'Delivered' END,
       (SELECT id FROM lt_customer WHERE n = 1 + g % :customers),
       (SELECT min(id) FROM cost_types) + g % 2,
       (SELECT min(id) FROM delivery_services),
       CASE WHEN g % 20 = 0 THEN (50000 + g % 100 * 1000)::numeric END,
       CASE WHEN g % 20 = 0 THEN 5000::numeric END,
       d, d
FROM (SELECT g, now() - (random() * :days || ' days')::interval AS d, 1 + g % :branches AS bn
      FROM generate_series(1, :tx) g) s
JOIN lt_branch o ON o.n = s.bn;

CREATE TEMP TABLE lt_tx AS
SELECT id, transaction_date, origin_branch_id, destination_branch_id, status,
       row_number() OVER (ORDER BY id) AS n
FROM transactions WHERE awb_no LIKE 'LT%';
CREATE INDEX ON lt_tx (id);
ANALYZE lt_tx;

INSERT INTO transaction_status_history (transaction_id, prior_status, new_status, changed_at, updated_at)
SELECT id, 'Open', status, transaction_date + interval '2 days', transaction_date + interval '2 days'
FROM lt_tx WHERE status <> 'Open';

INSERT INTO delivery_proofs (transaction_id, outcome, receiver_name, created_at, updated_at)
SELECT id, 'DELIVERED', 'Penerima ' || n, transaction_date + interval '2 days', transaction_date + interval '2 days'
FROM lt_tx WHERE status = 'Delivered';

-- One manifest per origin branch per day; every AWB older than 3 days is on one.
INSERT INTO manifests (manifest_no, manifest_date, type, branch_id, origin_branch_id, destination_branch_id, status, updated_at)
SELECT 'LTM-' || origin_branch_id || '-' || to_char(day, 'YYYYMMDD'), day + interval '18 hours', 'OUTBOUND',
       origin_branch_id, origin_branch_id, min(destination_branch_id), 'Closed', now()
FROM (SELECT origin_branch_id, destination_branch_id, date_trunc('day', transaction_date) AS day
      FROM lt_tx WHERE transaction_date < now() - interval '3 days') x
GROUP BY origin_branch_id, day;

INSERT INTO manifest_items (manifest_id, transaction_id, assigned_at, updated_at)
SELECT m.id, t.id, m.manifest_date, m.manifest_date
FROM lt_tx t
JOIN manifests m ON m.manifest_no = 'LTM-' || t.origin_branch_id || '-' || to_char(date_trunc('day', t.transaction_date), 'YYYYMMDD')
WHERE t.transaction_date < now() - interval '3 days';

INSERT INTO manifest_scans (manifest_id, transaction_id, piece, kind, branch_id, created_at)
SELECT mi.manifest_id, mi.transaction_id, 1, 'INBOUND', t.destination_branch_id, mi.assigned_at + interval '1 day'
FROM manifest_items mi JOIN lt_tx t ON t.id = mi.transaction_id;

-- Monthly invoices per customer for a slice of customers; about a third unpaid.
INSERT INTO fin_invoices ("branchId", "customerId", status, "invoiceDate", "dueDate", total, number, "updatedAt")
SELECT c.branch_id, c.id, 'ISSUED', m::date, (m + interval '30 days')::date,
       (100000 + (c.n % 90) * 25000)::numeric, 'LTI-' || c.id || '-' || to_char(m, 'YYYYMM'), now()
FROM lt_customer c
CROSS JOIN generate_series(date_trunc('month', now()) - interval '23 months', date_trunc('month', now()), interval '1 month') m
WHERE c.n % 6 = 0;

INSERT INTO fin_receipts ("invoiceId", amount, "receivedDate", method, reference, note)
SELECT id, total, ("invoiceDate" + 20), 'TRANSFER', 'LT', 'load test'
FROM fin_invoices WHERE number LIKE 'LTI-%' AND id % 3 <> 0;

COMMIT;
ANALYZE;
SELECT 'branches' AS t, count(*) FROM branches WHERE code LIKE 'LT%'
UNION ALL SELECT 'customers', count(*) FROM lt_customer
UNION ALL SELECT 'bookings', count(*) FROM bookings WHERE booking_no LIKE 'LTB%'
UNION ALL SELECT 'transactions', count(*) FROM lt_tx
UNION ALL SELECT 'manifests', count(*) FROM manifests WHERE manifest_no LIKE 'LTM-%'
UNION ALL SELECT 'manifest_items', count(*) FROM manifest_items mi JOIN lt_tx t ON t.id = mi.transaction_id
UNION ALL SELECT 'invoices', count(*) FROM fin_invoices WHERE number LIKE 'LTI-%';
