import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import pg from "pg";
import { localDatabaseUrl } from "./local-database.mjs";

/**
 * Local test accounts, one per provider group (D-46), for checking menus and
 * rights by group. Local development database only (guarded). Idempotent:
 * an existing username is left unchanged.
 * Run: node prisma/seed-test-users.mjs
 * Test password for every account: 123456 (requesting user, 2026-12-15).
 * Never run against staging or production.
 */
const PASSWORD = "123456";
const accounts = [
  ["test_administrator", "ADMINISTRATOR"],
  ["test_admin_cabang", "ADMIN CABANG"],
  ["test_operational", "OPERATIONAL"],
  ["test_courier", "COURIER"],
  ["test_customer", "CUSTOMER"],
  ["test_finance", "FINANCE"],
  ["test_cs", "CUSTOMER SERVICE"],
  ["test_marketing", "MARKETING"],
];

const { Client } = pg;
const db = new Client({
  connectionString: localDatabaseUrl(process.env.DATABASE_URL, {
    purpose: "seed",
    nodeEnv: process.env.NODE_ENV,
  }),
});
try {
  await db.connect();
  const {
    rows: [branch],
  } = await db.query(
    "SELECT id, name FROM branches WHERE deleted_at IS NULL ORDER BY id LIMIT 1",
  );
  const password = await hashPassword(PASSWORD);
  for (const [username, groupName] of accounts) {
    const {
      rows: [group],
    } = await db.query("SELECT id FROM user_groups WHERE name = $1", [
      groupName,
    ]);
    if (!group) {
      console.log(`${username}: group ${groupName} not found, skipped`);
      continue;
    }
    const { rowCount } = await db.query(
      "SELECT 1 FROM auth_users WHERE username = $1",
      [username],
    );
    if (rowCount) {
      console.log(`${username}: exists, unchanged`);
      continue;
    }
    await db.query("BEGIN");
    try {
      const {
        rows: [user],
      } = await db.query(
        `INSERT INTO auth_users (name, username, display_username, email, email_verified, status, group_id, updated_at)
         VALUES ($1, $2, $2, $3, true, 'ACTIVE', $4, now()) RETURNING id`,
        [
          `Test ${groupName}`,
          username,
          `${username}@example.invalid`,
          group.id,
        ],
      );
      await db.query(
        `INSERT INTO auth_accounts (account_id, provider_id, user_id, password, updated_at)
         VALUES ($1, 'credential', $2, $3, now())`,
        [String(user.id), user.id, password],
      );
      if (branch)
        await db.query(
          "INSERT INTO user_allowed_branches (user_id, branch_id, updated_at) VALUES ($1, $2, now())",
          [user.id, branch.id],
        );
      await db.query("COMMIT");
    } catch (error) {
      await db.query("ROLLBACK");
      throw error;
    }
    console.log(
      `${username}: created in ${groupName}${branch ? `, branch ${branch.name}` : ""}`,
    );
  }
} catch (error) {
  console.error(
    "Test user seed failed (local database only).",
    error instanceof Error ? error.message : "",
  );
  process.exitCode = 1;
} finally {
  await db.end();
}
