import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validPermission } from "../../src/features/identity/permissions";

const sql = readFileSync(
  "prisma/migrations/20261215000200_provider_user_groups/migration.sql",
  "utf8",
);
const grants = [
  ...sql.matchAll(/^\s+\('([^']+)', '([a-z_]+)', '([a-z]+)'\)/gm),
].map(([, group, resource, action]) => ({ group, resource, action }));

describe("provider user groups seeder (D-46)", () => {
  it("grants only rights that exist in the LMS permission inventory", () => {
    expect(grants.length).toBeGreaterThan(300);
    for (const grant of grants) expect(validPermission(grant)).toBe(true);
  });
  it("gives full access to ADMINISTRATOR only", () => {
    expect(grants.filter((grant) => grant.resource === "system_admin")).toEqual(
      [{ group: "ADMINISTRATOR", resource: "system_admin", action: "manage" }],
    );
  });
  it("keeps every grant paired with view for its resource", () => {
    for (const grant of grants.filter(
      (g) => g.resource !== "system_admin" && g.resource !== "awb_scan",
    ))
      expect(
        grants.some(
          (g) =>
            g.group === grant.group &&
            g.resource === grant.resource &&
            g.action === "view",
        ),
      ).toBe(true);
  });
});
