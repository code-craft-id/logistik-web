-- Merge duplicate Kabupaten/Kota (audit 2026-12-22). 20261203000100_wilayah_indonesia
-- only linked old rows whose name equals the official one, so "Gianyar" got a
-- second row "Kabupaten Gianyar". An old row (no code) is merged into the
-- official row when its name, without the Kabupaten/Kab./Kota prefix, matches
-- exactly ONE official row (of the same kind when the old name states one, and
-- in the same province when the old row is linked to an official province).
-- Ambiguous ("Bogor": Kabupaten and Kota) or unknown names are left as they are.
-- Impact: customers, consignees and districts are moved to the official row,
-- empty Provinsi / Branch Group / Initial Airport on it are filled from the old
-- row, and the old row is soft deleted. Running it again changes nothing.
-- Rollback: restore from the backup taken before the deploy (forward fix only).

CREATE TEMP TABLE "_regency_key" AS
SELECT s."id", s."code",
  CASE
    WHEN s."n" ~ '^(KABUPATEN|KAB) ' THEN 'KAB'
    WHEN s."n" ~ '^(KOTA|KOTAMADYA|KODYA) ' THEN 'KOTA'
  END AS "kind",
  replace(regexp_replace(s."n", '^(KABUPATEN|KAB|KOTAMADYA|KODYA|KOTA)( ADMINISTRASI| ADM)? ', ''), ' ', '') AS "key",
  s."province_code"
FROM (
  SELECT r."id", r."code", p."code" AS "province_code",
    trim(regexp_replace(upper(replace(r."name", '.', ' ')), '\s+', ' ', 'g')) AS "n"
  FROM "regencies" r
  LEFT JOIN "provinces" p ON p."id" = r."province_id"
  WHERE r."deleted_at" IS NULL
) s;

CREATE TEMP TABLE "_regency_merge" AS
SELECT o."id" AS "old_id", min(f."id") AS "new_id"
FROM "_regency_key" o
JOIN "_regency_key" f
  ON f."code" IS NOT NULL
  AND f."key" = o."key"
  AND (o."kind" IS NULL OR o."kind" = f."kind")
  AND (o."province_code" IS NULL OR left(f."code", 2) = o."province_code")
WHERE o."code" IS NULL
GROUP BY o."id"
HAVING count(*) = 1;

-- Keep what was filled in by hand: the lowest old id that has a value wins.
UPDATE "regencies" t SET
  "branch_id" = COALESCE(t."branch_id", s."branch_id"),
  "initial_airport" = COALESCE(t."initial_airport", s."initial_airport"),
  "province_id" = COALESCE(t."province_id", s."province_id"),
  "status" = CASE WHEN s."all_inactive" THEN 'INACTIVE' ELSE t."status" END,
  "updated_at" = now()
FROM (
  SELECT m."new_id",
    (array_agg(o."branch_id" ORDER BY o."id") FILTER (WHERE o."branch_id" IS NOT NULL))[1] AS "branch_id",
    (array_agg(o."initial_airport" ORDER BY o."id") FILTER (WHERE o."initial_airport" <> ''))[1] AS "initial_airport",
    (array_agg(o."province_id" ORDER BY o."id") FILTER (WHERE o."province_id" IS NOT NULL))[1] AS "province_id",
    bool_and(o."status" = 'INACTIVE') AS "all_inactive"
  FROM "_regency_merge" m
  JOIN "regencies" o ON o."id" = m."old_id"
  GROUP BY m."new_id"
) s
WHERE t."id" = s."new_id";

UPDATE "customers" t SET "regency_id" = m."new_id", "updated_at" = now()
FROM "_regency_merge" m WHERE t."regency_id" = m."old_id";
UPDATE "consignees" t SET "regency_id" = m."new_id", "updated_at" = now()
FROM "_regency_merge" m WHERE t."regency_id" = m."old_id";
UPDATE "districts" t SET "regency_id" = m."new_id", "updated_at" = now()
FROM "_regency_merge" m WHERE t."regency_id" = m."old_id";

UPDATE "regencies" t SET "deleted_at" = now(), "updated_at" = now()
FROM "_regency_merge" m WHERE t."id" = m."old_id";

DROP TABLE "_regency_merge";
DROP TABLE "_regency_key";
