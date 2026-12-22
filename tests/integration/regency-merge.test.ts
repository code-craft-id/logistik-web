import { readFileSync } from "node:fs";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../support/test-database-url";

/**
 * Migration 20261222000200: old Kabupaten/Kota rows that the area import
 * duplicated are merged into the official ones. Everything runs in one
 * transaction that is rolled back.
 */
const url = testDatabaseUrl(
  process.env.TEST_DATABASE_URL,
  process.env.DATABASE_URL,
);
const sql = readFileSync(
  "prisma/migrations/20261222000200_merge_duplicate_regencies/migration.sql",
  "utf8",
);
const db = new Client({ connectionString: url });

beforeAll(async () => {
  await db.connect();
  await db.query("BEGIN");
});
afterAll(async () => {
  await db.query("ROLLBACK");
  await db.end();
});

describe("merge duplicate regencies", () => {
  it("moves references to the official row and leaves ambiguous or unknown names", async () => {
    const names = [
      "Gianyar",
      "gianyar",
      "KAB. BADUNG",
      "Denpasar",
      "Jakarta Selatan",
      "Kab Bogor",
      "Bogor",
      "Negeri Antah",
    ];
    const old: Record<string, number> = {};
    for (const name of names) {
      const { rows } = await db.query(
        `INSERT INTO regencies (name, status, initial_airport, created_at, updated_at)
         VALUES ($1, 'ACTIVE', $2, now(), now()) RETURNING id`,
        [name, name === "Gianyar" ? "DPS" : null],
      );
      old[name] = rows[0].id;
      await db.query(
        `INSERT INTO customers (name, regency_id, created_at, updated_at)
         VALUES ($1, $2, now(), now())`,
        [`FAKE MERGE ${name}`, old[name]],
      );
    }

    const linked = async () => {
      const { rows } = await db.query(
        `SELECT c.name, r.name AS regency, r.id FROM customers c
         JOIN regencies r ON r.id = c.regency_id
         WHERE c.name LIKE 'FAKE MERGE %' AND r.deleted_at IS NULL`,
      );
      return Object.fromEntries(
        rows.map((r) => [r.name.replace("FAKE MERGE ", ""), r.regency]),
      );
    };
    await db.query(sql);
    const expected = {
      Gianyar: "Kabupaten Gianyar",
      gianyar: "Kabupaten Gianyar",
      "KAB. BADUNG": "Kabupaten Badung",
      Denpasar: "Kota Denpasar",
      "Jakarta Selatan": "Kota Administrasi Jakarta Selatan",
      "Kab Bogor": "Kabupaten Bogor",
      // Kabupaten Bogor and Kota Bogor both exist: not guessed.
      Bogor: "Bogor",
      "Negeri Antah": "Negeri Antah",
    };
    expect(await linked()).toEqual(expected);
    const airport = await db.query(
      "SELECT initial_airport FROM regencies WHERE code = '51.04'",
    );
    expect(airport.rows[0].initial_airport).toBe("DPS");

    // Running it again changes nothing.
    await db.query(sql);
    expect(await linked()).toEqual(expected);
  });
});
