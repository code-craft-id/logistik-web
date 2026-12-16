import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, expect, it } from "vitest";
import { loadAccessActor } from "../../src/features/identity/server/access";
import { createLandingContentService } from "../../src/features/landing/server/service";
import { PrismaClient } from "../../src/lib/db/generated/client";
import { testDatabaseUrl } from "../support/test-database-url";

const db = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: testDatabaseUrl(
      process.env.TEST_DATABASE_URL,
      process.env.DATABASE_URL,
    ),
  }),
});
const svc = createLandingContentService(db);
const tag = randomUUID().slice(0, 8);
const ids: { users: number[]; groups: number[] } = { users: [], groups: [] };
afterAll(async () => {
  await db.identityAuditEvent.deleteMany({
    where: { actorId: { in: ids.users } },
  });
  await db.landingService.deleteMany({
    where: { slug: { startsWith: `fake-${tag}` } },
  });
  await db.landingStep.deleteMany({
    where: { title: { startsWith: `FAKE ${tag}` } },
  });
  await db.user.deleteMany({ where: { id: { in: ids.users } } });
  await db.permission.deleteMany({ where: { groupId: { in: ids.groups } } });
  await db.userGroup.deleteMany({ where: { id: { in: ids.groups } } });
  await db.$disconnect();
});

// Uses fake groups and users; the settings row is saved back unchanged.
it("lets only administrators create, edit and soft-delete landing content", async () => {
  const admin = await db.userGroup.create({
    data: {
      name: `FAKE LANDING ADMIN ${tag}`,
      permissions: { create: { resource: "system_admin", action: "manage" } },
    },
  });
  const reader = await db.userGroup.create({
    data: { name: `FAKE LANDING READER ${tag}` },
  });
  ids.groups.push(admin.id, reader.id);
  for (const g of ids.groups)
    ids.users.push(
      (
        await db.user.create({
          data: {
            name: "FAKE Landing test",
            email: `${randomUUID()}@example.invalid`,
            groupId: g,
          },
        })
      ).id,
    );
  const a = await loadAccessActor(db, ids.users[0]);
  const r = await loadAccessActor(db, ids.users[1]);
  const form = {
    name: "Tmp",
    slug: `fake-${tag}`,
    summary: "S",
    details: "a\nb",
    icon: "truck",
    sortOrder: "5",
    isActive: "on",
  };
  expect((await svc.createLandingService(r, form)).ok).toBe(false);
  expect((await svc.createLandingService(a, form)).ok).toBe(true);
  const dup = await svc.createLandingService(a, form);
  expect(dup.ok).toBe(false);
  const row = await db.landingService.findFirstOrThrow({
    where: { slug: `fake-${tag}` },
  });
  expect(row.details).toEqual(["a", "b"]);
  expect(
    (
      await svc.updateLandingService(a, String(row.id), {
        ...form,
        name: "Tmp2",
        isActive: undefined,
      })
    ).ok,
  ).toBe(true);
  const upd = await db.landingService.findUniqueOrThrow({
    where: { id: row.id },
  });
  expect([upd.name, upd.isActive]).toEqual(["Tmp2", false]);
  expect((await svc.deleteLandingService(a, String(row.id))).ok).toBe(true);
  expect(
    (await db.landingService.findUniqueOrThrow({ where: { id: row.id } }))
      .deletedAt,
  ).not.toBeNull();
  // The anchor is free again once the old service is deleted.
  expect((await svc.createLandingService(a, form)).ok).toBe(true);
  const st = {
    title: `FAKE ${tag}`,
    description: "d",
    sortOrder: "9",
    isActive: "on",
  };
  expect((await svc.createLandingStep(a, st)).ok).toBe(true);
  const s = await db.landingStep.findFirstOrThrow({
    where: { title: `FAKE ${tag}` },
  });
  expect(
    (await svc.updateLandingStep(a, String(s.id), { ...st, description: "e" }))
      .ok,
  ).toBe(true);
  expect((await svc.deleteLandingStep(a, String(s.id))).ok).toBe(true);
  const before = await db.landingSetting.findUniqueOrThrow({
    where: { id: 1 },
  });
  const { id: _i, createdAt: _c, updatedAt: _u, ...text } = before;
  expect((await svc.saveLandingSettings(a, { ...text, phone: "x" })).ok).toBe(
    false,
  );
  expect((await svc.saveLandingSettings(a, text)).ok).toBe(true);
  const audits = await db.identityAuditEvent.findMany({
    where: { actorId: ids.users[0] },
    select: { action: true },
  });
  expect(audits.map((x) => x.action)).toEqual(
    expect.arrayContaining([
      "LANDING_SERVICE_CREATED",
      "LANDING_SERVICE_UPDATED",
      "LANDING_SERVICE_DELETED",
      "LANDING_STEP_CREATED",
      "LANDING_STEP_UPDATED",
      "LANDING_STEP_DELETED",
      "LANDING_SETTINGS_UPDATED",
    ]),
  );
});
