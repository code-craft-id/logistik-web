import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { verifyPassword } from "better-auth/crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { fullAccessPermission } from "../../src/features/identity/permissions";
import { loadAccessActor } from "../../src/features/identity/server/access";
import { createIdentityService } from "../../src/features/identity/server/service";
import { PrismaClient } from "../../src/lib/db/generated/client";
import { testDatabaseUrl } from "../support/test-database-url";

const connectionString = testDatabaseUrl(
  process.env.TEST_DATABASE_URL,
  process.env.DATABASE_URL,
);
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const users: number[] = [];
const groups: number[] = [];
const branches: number[] = [];
const couriers: number[] = [];
const customers: number[] = [];
const vendors: number[] = [];
const marketing: number[] = [];
let companyId: number;
let officeId: number;
let adminId: number;
let readerId: number;
let memberId: number;
let outsideId: number;
let adminGroupId: number;
let readerGroupId: number;
let emptyGroupId: number;
const service = (userId: number) =>
  createIdentityService(db, () => loadAccessActor(db, userId));
async function user(groupId: number, branchId?: number) {
  const suffix = randomUUID().slice(0, 8);
  const record = await db.user.create({
    data: {
      name: "FAKE Identity test",
      username: `fake_${suffix}`,
      email: `${suffix}@example.invalid`,
      groupId,
      allowedBranches: branchId ? { create: { branchId } } : undefined,
    },
  });
  users.push(record.id);
  return record.id;
}
beforeEach(async () => {
  const suffix = randomUUID().slice(0, 8);
  const company = await db.company.create({
    data: {
      name: `FAKE PLT ${suffix}`,
      isDepositAgent: false,
      showPriceOnPrint: false,
    },
  });
  companyId = company.id;
  const office = await db.office.create({
    data: {
      name: "FAKE PLT Office",
      code: suffix,
      companyId,
      status: "ACTIVE",
    },
  });
  officeId = office.id;
  for (const code of ["A", "B"]) {
    branches.push(
      (
        await db.branch.create({
          data: {
            officeId,
            name: `FAKE PLT ${code}`,
            code: `${suffix}${code}`,
            status: "ACTIVE",
          },
        })
      ).id,
    );
  }
  const administrator = await db.userGroup.create({
    data: {
      name: `FAKE Administrator ${suffix}`,
      permissions: { create: fullAccessPermission },
    },
  });
  const reader = await db.userGroup.create({
    data: {
      name: `FAKE Reader ${suffix}`,
      permissions: { create: { resource: "user", action: "view" } },
    },
  });
  const empty = await db.userGroup.create({
    data: { name: `FAKE Empty ${suffix}` },
  });
  groups.push(administrator.id, reader.id, empty.id);
  adminGroupId = administrator.id;
  readerGroupId = reader.id;
  emptyGroupId = empty.id;
  adminId = await user(adminGroupId);
  readerId = await user(readerGroupId, branches[0]);
  memberId = await user(readerGroupId, branches[0]);
  outsideId = await user(readerGroupId, branches[1]);
});
afterEach(async () => {
  // Exact fixture IDs only; no reset, truncate or production/development connection.
  await db.identityAuditEvent.deleteMany({ where: { actorId: { in: users } } });
  await db.user.deleteMany({ where: { id: { in: users } } });
  await db.courier.deleteMany({ where: { id: { in: couriers } } });
  await db.customer.deleteMany({ where: { id: { in: customers } } });
  await db.vendor.deleteMany({ where: { id: { in: vendors } } });
  await db.marketingPerson.deleteMany({ where: { id: { in: marketing } } });
  await db.userGroup.deleteMany({ where: { id: { in: groups } } });
  await db.branch.deleteMany({ where: { id: { in: branches } } });
  await db.office.delete({ where: { id: officeId } });
  await db.company.delete({ where: { id: companyId } });
  users.length = 0;
  couriers.length = 0;
  customers.length = 0;
  vendors.length = 0;
  marketing.length = 0;
  groups.length = 0;
  branches.length = 0;
});
afterAll(() => db.$disconnect());

describe("PLT-01 persistent groups and permission inheritance", () => {
  it("preserves inactive existing assignments during maintenance but rejects new assignments and reactivation", async () => {
    await db.branch.update({
      where: { id: branches[0] },
      data: { status: "INACTIVE" },
    });
    await db.userGroup.update({
      where: { id: readerGroupId },
      data: { status: "INACTIVE" },
    });
    await expect(
      service(adminId).updateUser(memberId, {
        name: "FAKE Maintenance",
        groupId: readerGroupId,
        branchIds: [branches[0]],
      }),
    ).resolves.toEqual({ success: true });
    expect(
      await db.userAllowedBranch.count({
        where: { userId: memberId, branchId: branches[0] },
      }),
    ).toBe(1);
    await expect(
      service(adminId).updateUser(outsideId, { branchIds: [branches[0]] }),
    ).rejects.toThrow();
    await service(adminId).updateUser(memberId, { status: "INACTIVE" });
    await expect(
      service(adminId).updateUser(memberId, { status: "ACTIVE" }),
    ).rejects.toThrow();
  });
  it("searches and pages assignment choices beyond 100 rows without widening branch or grant access", async () => {
    const tag = randomUUID().slice(0, 8);
    const branchRows = await db.branch.createManyAndReturn({
      data: Array.from({ length: 105 }, (_, index) => ({
        officeId,
        name: `FAKE OPTIONS ${tag} ${String(index).padStart(3, "0")}`,
        code: `${tag}-${String(index).padStart(3, "0")}`,
        status: "ACTIVE" as const,
      })),
    });
    branches.push(...branchRows.map((row) => row.id));
    const groupRows = await db.userGroup.createManyAndReturn({
      data: Array.from({ length: 105 }, (_, index) => ({
        name: `FAKE OPTIONS ${tag} ${String(index).padStart(3, "0")}`,
        status: "ACTIVE" as const,
      })),
    });
    groups.push(...groupRows.map((row) => row.id));
    const search = `FAKE OPTIONS ${tag}`;
    expect(
      await service(adminId).getBranchesForAssignment({
        search,
        page: 3,
        pageSize: 50,
      }),
    ).toHaveLength(5);
    expect(
      await service(adminId).getGroupsForAssignment({
        search,
        page: 3,
        pageSize: 50,
      }),
    ).toHaveLength(5);
    expect(
      (
        await service(adminId).getPermissionMatrix({
          search,
          page: 3,
          pageSize: 50,
        })
      ).groups,
    ).toHaveLength(5);
    const target = groupRows.find((row) => row.name.endsWith("104"));
    expect(
      (await service(adminId).getPermissionMatrix({ groupId: target?.id }))
        .groups[0].group.id,
    ).toBe(target?.id);
    expect(
      await service(readerId).getBranchesForAssignment({ search }),
    ).toEqual([]);
    const privileged = groupRows[0];
    await db.permission.create({
      data: {
        groupId: privileged.id,
        resource: "system_admin",
        action: "manage",
      },
    });
    expect(
      await service(readerId).getGroupsForAssignment({
        search: privileged.name,
      }),
    ).toEqual([]);
    await expect(
      service(adminId).getBranchesForAssignment({ pageSize: 1000 }),
    ).rejects.toThrow();
  });
  it("rejects a mutation when the initiating session is revoked before acquiring the policy lock", async () => {
    let checks = 0;
    const scoped = createIdentityService(db, async () => {
      checks += 1;
      return checks === 1 ? loadAccessActor(db, adminId) : null;
    });
    const name = `FAKE Revoked ${randomUUID()}`;
    await expect(scoped.createUserGroup({ name })).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      status: 401,
    });
    expect(checks).toBe(2);
    expect(await db.userGroup.count({ where: { name } })).toBe(0);
    expect(
      await db.identityAuditEvent.count({ where: { actorId: adminId } }),
    ).toBe(0);
  });
  it("filters records and totals in SQL and denies direct cross-branch record access", async () => {
    const page = await service(readerId).getUsers({});
    expect(page.items.map((entry) => entry.id).sort()).toEqual(
      [readerId, memberId].sort(),
    );
    expect(page.pagination.total).toBe(2);
    await expect(
      service(readerId).getUserById(outsideId),
    ).rejects.toMatchObject({ status: 404 });
    await db.userAllowedBranch.deleteMany({ where: { userId: readerId } });
    expect((await service(readerId).getUsers({})).pagination.total).toBe(0);
  });
  it("changes a user's group atomically and rechecks the new permissions immediately", async () => {
    await db.session.create({
      data: {
        userId: readerId,
        token: `FAKE-${randomUUID()}`,
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    await service(adminId).updateUser(readerId, { groupId: emptyGroupId });
    await expect(service(readerId).getUsers({})).rejects.toMatchObject({
      status: 403,
    });
    expect(await db.session.count({ where: { userId: readerId } })).toBe(1);
    await service(adminId).updateUser(readerId, { groupId: readerGroupId });
    expect((await service(readerId).getUsers({})).pagination.total).toBe(2);
    expect(
      await db.identityAuditEvent.count({
        where: { subjectId: readerId, action: "USER_UPDATED" },
      }),
    ).toBe(2);
    const firstChange = await db.identityAuditEvent.findFirstOrThrow({
      where: { subjectId: readerId, action: "USER_UPDATED" },
      orderBy: { id: "asc" },
    });
    expect(firstChange.details).toMatchObject({
      priorGroupId: readerGroupId,
      groupId: emptyGroupId,
      priorBranchIds: [branches[0]],
      branchIds: [branches[0]],
    });
  });
  it("hides the HELP_AI_ADMIN account from other administrators but not from itself", async () => {
    const hidden = await db.user.findUniqueOrThrow({
      where: { id: readerId },
      select: { username: true },
    });
    process.env.HELP_AI_ADMIN = String(hidden.username);
    try {
      const search = { search: String(hidden.username) };
      expect((await service(adminId).getUsers(search)).items).toEqual([]);
      await expect(
        service(adminId).getUserById(readerId),
      ).rejects.toMatchObject({ status: 404 });
      await expect(
        service(adminId).updateUser(readerId, { password: "FAKE-password-1" }),
      ).rejects.toMatchObject({ status: 404 });
      await expect(service(adminId).deleteUser(readerId)).rejects.toMatchObject(
        {
          status: 404,
        },
      );
      process.env.HELP_AI_ADMIN = "";
      expect((await service(adminId).getUsers(search)).items).toHaveLength(1);
    } finally {
      delete process.env.HELP_AI_ADMIN;
    }
  });
  it("gives the HELP_AI_ADMIN account no rights, never counts it as the last administrator and reserves its username", async () => {
    // The hidden account sits in the full-access group, as it would if an
    // administrator created it there.
    const hiddenId = await user(adminGroupId);
    const hidden = await db.user.findUniqueOrThrow({
      where: { id: hiddenId },
      select: { username: true },
    });
    process.env.HELP_AI_ADMIN = String(hidden.username).toUpperCase();
    try {
      // Every service reloads the actor through loadAccessActor.
      expect((await loadAccessActor(db, hiddenId))?.group?.permissions).toEqual(
        [],
      );
      await expect(
        service(hiddenId).createUserGroup({ name: `FAKE ${randomUUID()}` }),
      ).rejects.toMatchObject({ status: 403 });
      // Only the hidden account would be left: still the last administrator.
      await expect(service(adminId).deleteUser(adminId)).rejects.toMatchObject({
        code: "LAST_ADMIN",
      });
      // Nobody can take the reserved username through user management.
      await expect(
        service(adminId).updateUser(memberId, {
          username: String(hidden.username),
        }),
      ).rejects.toMatchObject({ code: "USERNAME_RESERVED", status: 409 });
    } finally {
      delete process.env.HELP_AI_ADMIN;
    }
    expect(
      (await loadAccessActor(db, hiddenId))?.group?.permissions.length,
    ).toBeGreaterThan(0);
  });
  it("revokes an entire group's permission live and does not infer privileges from its name", async () => {
    await service(adminId).updateUserGroup(readerGroupId, {
      name: `Administrator-${randomUUID().slice(0, 8)}`,
    });
    await expect(service(readerId).getUserGroups({})).rejects.toMatchObject({
      status: 403,
    });
    await service(adminId).updatePermissionMatrix({
      groupId: readerGroupId,
      permissions: [{ resource: "user", action: "view", granted: false }],
    });
    await expect(service(readerId).getUsers({})).rejects.toMatchObject({
      status: 403,
    });
    const change = await db.identityAuditEvent.findFirstOrThrow({
      where: {
        subjectType: "group",
        subjectId: readerGroupId,
        action: "PERMISSIONS_UPDATED",
      },
    });
    expect(change.details).toMatchObject({
      grants: [
        {
          resource: "user",
          action: "view",
          granted: false,
          previouslyGranted: true,
        },
      ],
    });
  });
  it("rejects privilege and branch escalation without creating a partial user", async () => {
    await db.permission.createMany({
      data: [
        { groupId: readerGroupId, resource: "user", action: "create" },
        { groupId: readerGroupId, resource: "permission", action: "update" },
      ],
    });
    const count = await db.user.count();
    const input = {
      name: "FAKE Escalation",
      username: "fake_escalation",
      email: "escalation@example.invalid",
      password: "FAKE-password",
      groupId: adminGroupId,
      branchIds: [branches[0]],
    };
    await expect(service(readerId).createUser(input)).rejects.toMatchObject({
      status: 403,
    });
    await expect(
      service(readerId).createUser({
        ...input,
        groupId: emptyGroupId,
        branchIds: [branches[1]],
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      service(readerId).updatePermissionMatrix({
        groupId: emptyGroupId,
        permissions: [{ ...fullAccessPermission, granted: true }],
      }),
    ).rejects.toMatchObject({ status: 403 });
    expect(await db.user.count()).toBe(count);
  });
  it("rolls back branch replacements on a late username uniqueness failure", async () => {
    const existing = await db.user.findUniqueOrThrow({
      where: { id: readerId },
    });
    const audits = await db.identityAuditEvent.count();
    if (!existing.username) throw new Error("Missing test username");
    await expect(
      service(adminId).updateUser(memberId, {
        branchIds: [branches[1]],
        username: existing.username,
      }),
    ).rejects.toMatchObject({ code: "P2002" });
    expect(
      (
        await db.userAllowedBranch.findMany({ where: { userId: memberId } })
      ).map((entry) => entry.branchId),
    ).toEqual([branches[0]]);
    expect(await db.identityAuditEvent.count()).toBe(audits);
  });
  it("creates username credentials and group assignment in one transaction without returning secrets", async () => {
    const suffix = randomUUID().slice(0, 8);
    const created = await service(adminId).createUser({
      name: "FAKE Created",
      username: `fake_${suffix}`,
      email: `${suffix}@example.invalid`,
      password: "FAKE-password",
      groupId: readerGroupId,
      branchIds: [branches[0]],
    });
    users.push(created.id);
    const credential = await db.authAccount.findFirstOrThrow({
      where: { userId: created.id, providerId: "credential" },
    });
    if (!credential.password) throw new Error("Missing test credential");
    expect(
      await verifyPassword({
        hash: credential.password,
        password: "FAKE-password",
      }),
    ).toBe(true);
    expect(credential.accountId).toBe(String(created.id));
    const dto = await service(adminId).getUserById(created.id);
    expect(dto.group?.id).toBe(readerGroupId);
    expect(JSON.stringify(dto)).not.toMatch(/password|authAccounts|token/);
  });
  it("retains a user's identity but blocks it and revokes sessions when deleted", async () => {
    await db.session.create({
      data: {
        userId: memberId,
        token: `FAKE-${randomUUID()}`,
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    await service(adminId).updateUser(memberId, { status: "INACTIVE" });
    // Inactive stays listed; deleted does not.
    expect(
      (await service(adminId).getUsers({ pageSize: 100 })).items.map(
        (entry) => entry.id,
      ),
    ).toContain(memberId);
    await service(adminId).deleteUser(memberId);
    const row = await db.user.findUniqueOrThrow({ where: { id: memberId } });
    expect(row).toMatchObject({ status: "INACTIVE", groupId: null });
    expect(row.deletedAt).not.toBeNull();
    expect(
      (await service(adminId).getUsers({ pageSize: 100 })).items.map(
        (entry) => entry.id,
      ),
    ).not.toContain(memberId);
    await expect(
      service(adminId).updateUser(memberId, { status: "ACTIVE" }),
    ).rejects.toMatchObject({ status: 404 });
    expect(await db.session.count({ where: { userId: memberId } })).toBe(0);
    await expect(service(memberId).getUsers({})).rejects.toMatchObject({
      status: 401,
    });
  });
  it("soft deletes groups without losing historical user references", async () => {
    await service(adminId).deleteUserGroup(readerGroupId);
    expect(
      (await db.user.findUniqueOrThrow({ where: { id: memberId } })).groupId,
    ).toBe(readerGroupId);
    expect(
      (await db.userGroup.findUniqueOrThrow({ where: { id: readerGroupId } }))
        .deletedAt,
    ).not.toBeNull();
    await expect(service(readerId).getUsers({})).rejects.toMatchObject({
      status: 401,
    });
    expect(
      (await service(adminId).getUserGroups({})).items.some(
        (entry) => entry.id === readerGroupId,
      ),
    ).toBe(false);
  });
  it("protects the final administrator and rolls back its session deletion", async () => {
    await db.session.create({
      data: {
        userId: adminId,
        token: `FAKE-${randomUUID()}`,
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    await expect(service(adminId).deleteUser(adminId)).rejects.toMatchObject({
      code: "LAST_ADMIN",
      status: 409,
    });
    await expect(
      service(adminId).updatePermissionMatrix({
        groupId: adminGroupId,
        permissions: [{ ...fullAccessPermission, granted: false }],
      }),
    ).rejects.toMatchObject({ code: "LAST_ADMIN" });
    expect(
      (await db.user.findUniqueOrThrow({ where: { id: adminId } })).status,
    ).toBe("ACTIVE");
    expect(await db.session.count({ where: { userId: adminId } })).toBe(1);
  });
  it("serializes concurrent administrator demotions so they cannot remove every administrator", async () => {
    const secondGroup = await db.userGroup.create({
      data: {
        name: `FAKE Second Admin ${randomUUID().slice(0, 8)}`,
        permissions: { create: fullAccessPermission },
      },
    });
    groups.push(secondGroup.id);
    const second = await user(secondGroup.id);
    const results = await Promise.allSettled([
      service(adminId).updateUser(second, { groupId: readerGroupId }),
      service(second).updateUser(adminId, { groupId: readerGroupId }),
    ]);
    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    expect(
      await db.user.count({
        where: {
          status: "ACTIVE",
          group: {
            is: {
              status: "ACTIVE",
              deletedAt: null,
              permissions: { some: fullAccessPermission },
            },
          },
        },
      }),
    ).toBe(1);
  });
});

describe("Manajemen User optional courier link (OBSERVED provider Courier field)", () => {
  async function courier(
    branchId: number | null,
    status: "ACTIVE" | "INACTIVE" = "ACTIVE",
  ) {
    const record = await db.courier.create({
      data: {
        name: `FAKE Kurir ${randomUUID().slice(0, 6)}`,
        address: "FAKE address",
        nationalIdNumber: "0000000000000000",
        phone: "0800000000",
        branchId,
        status,
      },
    });
    couriers.push(record.id);
    return record.id;
  }
  function newUser(extra: Record<string, unknown> = {}) {
    const suffix = randomUUID().slice(0, 8);
    return {
      name: "FAKE Courier account",
      username: `fake_${suffix}`,
      email: `${suffix}@example.invalid`,
      password: "FAKE-password",
      groupId: readerGroupId,
      branchIds: [branches[0]],
      ...extra,
    };
  }
  async function manager() {
    const group = await db.userGroup.create({
      data: {
        name: `FAKE Manager ${randomUUID().slice(0, 8)}`,
        permissions: {
          create: ["view", "create", "update", "delete"].map((action) => ({
            resource: "user",
            action,
          })),
        },
      },
    });
    groups.push(group.id);
    return user(group.id, branches[0]);
  }

  it("is optional, shows on the user and is audited", async () => {
    const plain = await service(adminId).createUser(newUser());
    users.push(plain.id);
    expect((await service(adminId).getUserById(plain.id)).courier).toBeNull();

    const courierId = await courier(branches[0]);
    const linked = await service(adminId).createUser(newUser({ courierId }));
    users.push(linked.id);
    const dto = await service(adminId).getUserById(linked.id);
    expect(dto.courier).toMatchObject({ id: courierId, active: true });
    const created = await db.identityAuditEvent.findFirstOrThrow({
      where: { action: "USER_CREATED", subjectId: linked.id },
    });
    expect(created.details).toMatchObject({ courierId });

    await service(adminId).updateUser(linked.id, { courierId: null });
    expect((await service(adminId).getUserById(linked.id)).courier).toBeNull();
    const updated = await db.identityAuditEvent.findFirstOrThrow({
      where: { action: "USER_UPDATED", subjectId: linked.id },
    });
    expect(updated.details).toMatchObject({
      priorCourierId: courierId,
      courierId: null,
    });
  });

  it("links one courier to at most one account and releases it on delete", async () => {
    const courierId = await courier(branches[0]);
    await service(adminId).updateUser(memberId, { courierId });
    await expect(
      service(adminId).createUser(newUser({ courierId })),
    ).rejects.toMatchObject({ code: "COURIER_TAKEN", status: 409 });
    await expect(
      service(adminId).updateUser(readerId, { courierId }),
    ).rejects.toMatchObject({ code: "COURIER_TAKEN" });
    // Saving the same user again with its own courier is allowed.
    await service(adminId).updateUser(memberId, { courierId, name: "FAKE B" });

    await service(adminId).deleteUser(memberId);
    expect(
      (await db.user.findUniqueOrThrow({ where: { id: memberId } })).courierId,
    ).toBeNull();
    await service(adminId).updateUser(readerId, { courierId });
    expect((await service(adminId).getUserById(readerId)).courier?.id).toBe(
      courierId,
    );
  });

  it("rejects inactive or unknown couriers for a new link but keeps an existing one", async () => {
    const inactive = await courier(branches[0], "INACTIVE");
    await expect(
      service(adminId).updateUser(memberId, { courierId: inactive }),
    ).rejects.toMatchObject({ code: "INVALID_COURIER", status: 400 });
    await expect(
      service(adminId).updateUser(memberId, { courierId: 2_000_000_000 }),
    ).rejects.toMatchObject({ code: "INVALID_COURIER" });

    const courierId = await courier(branches[0]);
    await service(adminId).updateUser(memberId, { courierId });
    await db.courier.update({
      where: { id: courierId },
      data: { status: "INACTIVE" },
    });
    await service(adminId).updateUser(memberId, { courierId, name: "FAKE C" });
    expect(
      (await service(adminId).getUserById(memberId)).courier,
    ).toMatchObject({ id: courierId, active: false });
  });

  it("limits branch-scoped managers to couriers of their branches or without a branch", async () => {
    const managerId = await manager();
    const own = await courier(branches[0]);
    const shared = await courier(null);
    const other = await courier(branches[1]);
    const taken = await courier(branches[0]);
    await service(adminId).updateUser(readerId, { courierId: taken });

    const options = await service(managerId).getCouriersForAssignment({});
    const ids = options.map((option) => option.id);
    expect(ids).toEqual(expect.arrayContaining([own, shared]));
    expect(ids).not.toContain(other);
    expect(ids).not.toContain(taken);
    expect(
      (
        await service(managerId).getCouriersForAssignment({
          exceptUserId: readerId,
        })
      ).map((option) => option.id),
    ).toContain(taken);
    expect(options.find((option) => option.id === shared)?.name).toMatch(
      /semua cabang/,
    );

    await expect(
      service(managerId).updateUser(memberId, { courierId: other }),
    ).rejects.toMatchObject({ code: "INVALID_COURIER" });
    await service(managerId).updateUser(memberId, { courierId: own });
    const created = await service(managerId).createUser(
      newUser({ courierId: shared }),
    );
    users.push(created.id);
    expect((await service(adminId).getUserById(created.id)).courier?.id).toBe(
      shared,
    );
    expect(
      (await service(adminId).getCouriersForAssignment({})).map(
        (option) => option.id,
      ),
    ).toContain(other);
  });
});

describe("Manajemen User provider fields (OBSERVED Tambah User Management form)", () => {
  function newUser(extra: Record<string, unknown> = {}) {
    const suffix = randomUUID().slice(0, 8);
    return {
      firstName: "FAKE",
      lastName: "Orang",
      username: `fake_${suffix}`,
      email: `${suffix}@example.invalid`,
      password: "FAKE-password",
      confirmPassword: "FAKE-password",
      groupId: readerGroupId,
      branchIds: [branches[0]],
      ...extra,
    };
  }
  async function customer(branchId: number | null) {
    const record = await db.customer.create({
      data: { name: `FAKE Customer ${randomUUID().slice(0, 6)}`, branchId },
    });
    customers.push(record.id);
    return record.id;
  }
  async function vendor(status: "ACTIVE" | "INACTIVE" = "ACTIVE") {
    const record = await db.vendor.create({
      data: {
        name: `FAKE Vendor ${randomUUID().slice(0, 6)}`,
        address1: "FAKE",
        address2: "FAKE",
        city: "FAKE",
        postalCode: "00000",
        phone: "0800000000",
        fax: "",
        email: "vendor@example.invalid",
        contactName: "FAKE",
        branch: "FAKE",
        status,
      },
    });
    vendors.push(record.id);
    return record.id;
  }
  async function marketer(branchId: number | null) {
    const record = await db.marketingPerson.create({
      data: {
        name: `FAKE Marketing ${randomUUID().slice(0, 6)}`,
        address: "FAKE address",
        nationalIdNumber: "0000000000000000",
        phone: "0800000000",
        branchId,
      },
    });
    marketing.push(record.id);
    return record.id;
  }
  async function manager() {
    const group = await db.userGroup.create({
      data: {
        name: `FAKE Manager ${randomUUID().slice(0, 8)}`,
        permissions: {
          create: ["view", "create", "update", "delete"].map((action) => ({
            resource: "user",
            action,
          })),
        },
      },
    });
    groups.push(group.id);
    return user(group.id, branches[0]);
  }

  it("stores every provider field, joins first and last name and audits the links", async () => {
    const customerId = await customer(branches[0]);
    const vendorId = await vendor();
    const marketingPersonId = await marketer(null);
    const created = await service(adminId).createUser(
      newUser({
        codeInitial: " FK ",
        customerId,
        vendorId,
        marketingPersonId,
        level: "BRANCH",
      }),
    );
    users.push(created.id);
    const dto = await service(adminId).getUserById(created.id);
    expect(dto).toMatchObject({
      name: "FAKE Orang",
      firstName: "FAKE",
      lastName: "Orang",
      codeInitial: "FK",
      level: "BRANCH",
      customer: { id: customerId },
      vendor: { id: vendorId },
      marketingPerson: { id: marketingPersonId },
      image: null,
    });
    const audit = await db.identityAuditEvent.findFirstOrThrow({
      where: { action: "USER_CREATED", subjectId: created.id },
    });
    expect(audit.details).toMatchObject({
      customerId,
      vendorId,
      marketingPersonId,
      level: "BRANCH",
    });
    expect(
      (await service(adminId).getUsers({ search: "FK" })).items.map(
        (item) => item.id,
      ),
    ).toContain(created.id);

    await service(adminId).updateUser(created.id, {
      lastName: "",
      codeInitial: "",
      customerId: null,
      level: null,
    });
    expect(await service(adminId).getUserById(created.id)).toMatchObject({
      name: "FAKE",
      lastName: null,
      codeInitial: null,
      customer: null,
      level: null,
      vendor: { id: vendorId },
    });
  });

  it("keeps the older single name input working", async () => {
    const created = await service(adminId).createUser({
      ...newUser({ firstName: undefined, lastName: undefined }),
      name: "FAKE Nama Lengkap",
    });
    users.push(created.id);
    expect(await service(adminId).getUserById(created.id)).toMatchObject({
      name: "FAKE Nama Lengkap",
      firstName: "FAKE Nama Lengkap",
      lastName: null,
    });
    await service(adminId).updateUser(created.id, { name: "FAKE Baru" });
    expect(await service(adminId).getUserById(created.id)).toMatchObject({
      name: "FAKE Baru",
      firstName: "FAKE Baru",
    });
  });

  it("rejects a confirm password that differs and a missing first name", async () => {
    await expect(
      service(adminId).createUser(newUser({ confirmPassword: "other-pass" })),
    ).rejects.toThrow(/Konfirmasi password tidak sama/);
    await expect(
      service(adminId).createUser(newUser({ firstName: undefined })),
    ).rejects.toThrow(/Nama depan wajib diisi/);
    await expect(
      service(adminId).updateUser(memberId, {
        password: "new-password",
        confirmPassword: "different",
      }),
    ).rejects.toThrow(/Konfirmasi password tidak sama/);
  });

  it("checks links against scope and status and keeps Level Administrator for administrators", async () => {
    const managerId = await manager();
    const otherBranchCustomer = await customer(branches[1]);
    await expect(
      service(managerId).createUser(
        newUser({ customerId: otherBranchCustomer }),
      ),
    ).rejects.toMatchObject({ code: "INVALID_CUSTOMER", status: 400 });
    await expect(
      service(managerId).createUser(
        newUser({ vendorId: await vendor("INACTIVE") }),
      ),
    ).rejects.toMatchObject({ code: "INVALID_VENDOR" });
    await expect(
      service(managerId).createUser(
        newUser({ marketingPersonId: await marketer(branches[1]) }),
      ),
    ).rejects.toMatchObject({ code: "INVALID_MARKETING" });
    await expect(
      service(managerId).createUser(newUser({ level: "ADMINISTRATOR" })),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });

    const ownCustomer = await customer(branches[0]);
    const created = await service(managerId).createUser(
      newUser({ customerId: ownCustomer, level: "BRANCH" }),
    );
    users.push(created.id);
    const options = await service(managerId).getCustomersForAssignment({});
    expect(options.map((option) => option.id)).toContain(ownCustomer);
    expect(options.map((option) => option.id)).not.toContain(
      otherBranchCustomer,
    );
    // Level and links are labels: the account's access did not change.
    const actor = await loadAccessActor(db, created.id);
    expect(actor?.branchIds).toEqual([branches[0]]);
  });

  it("sets and clears the Foto and returns the replaced image id", async () => {
    expect(await service(adminId).assertPhotoTarget(memberId)).toBe(memberId);
    await expect(
      service(readerId).assertPhotoTarget(memberId),
    ).rejects.toMatchObject({ status: 403 });
    expect(
      await service(adminId).setUserPhoto(memberId, {
        url: "https://example.invalid/a.webp",
        publicId: "lms/users/a",
      }),
    ).toEqual({ previousPublicId: null });
    expect((await service(adminId).getUserById(memberId)).image).toBe(
      "https://example.invalid/a.webp",
    );
    expect(await service(adminId).setUserPhoto(memberId, null)).toEqual({
      previousPublicId: "lms/users/a",
    });
    expect((await service(adminId).getUserById(memberId)).image).toBeNull();
  });
});
