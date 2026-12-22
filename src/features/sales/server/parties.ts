import "server-only";

import { z } from "zod";
import {
  type AccessActor,
  isAdministrator,
} from "@/features/identity/permissions";
import {
  assertPermission,
  IdentityError,
} from "@/features/identity/server/access";
import { prisma } from "@/lib/db";

export type PartyKind = "customer" | "consignee";
export const PARTY_PAGE_SIZE = 25;

const text = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().max(max).nullable().optional(),
  );
const id = z.preprocess(
  (v) => (v === "" || v === undefined ? null : v),
  z.coerce.number().int().positive().nullable().optional(),
);
/** Like id, but a missing key stays undefined so the stored value is kept. */
const keptId = z.preprocess(
  (v) => (v === "" ? null : v),
  z.coerce.number().int().positive().nullable().optional(),
);
const email = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.email().max(150).nullable().optional(),
);
/** Provider Status ON/OFF; absent keeps the stored value. */
const status = z.enum(["ACTIVE", "INACTIVE"]).optional();
/** Provider Max Debt: rupiah, blank = no limit. */
const money = z.preprocess(
  (v) =>
    typeof v === "string"
      ? v.trim() === ""
        ? null
        : v.trim().replace(/[.\s]/g, "").replace(",", ".")
      : v,
  z
    .string()
    .regex(/^\d{1,16}(\.\d{1,2})?$/, "Max Debt harus angka rupiah.")
    .nullable()
    .optional(),
);

/** Provider "Akun" for a new customer, e.g. CUST0005. */
export function customerAccountCode(customerId: number) {
  return `CUST${String(customerId).padStart(4, "0")}`;
}

export const customerInput = z.strictObject({
  name: z.string().trim().min(1).max(150),
  address: text(500),
  phone: text(30),
  contactPerson: text(100),
  email,
  regencyId: keptId,
  fax: text(30),
  branchId: id,
  marketingPersonId: id,
  termId: id,
  costTypeId: id,
  /** Provider "WA Notif": Y = send WhatsApp notifications to this customer. */
  whatsAppNotificationEnabled: z.preprocess(
    (v) => (v === "Y" ? true : v === "N" ? false : v),
    z.boolean().optional(),
  ),
  /** Provider POD: 1 = Required, 0 = Not Required. */
  podRequired: z.preprocess(
    (v) => (v === "1" ? true : v === "0" ? false : v === "" ? null : v),
    z.boolean().nullable().optional(),
  ),
  status,
  /** Provider NPWP tab. */
  taxNumber: text(30),
  taxName: text(150),
  taxAddress1: text(500),
  taxAddress2: text(500),
  taxCity: text(100),
  taxPostalCode: text(10),
  /** Provider Data Account tab. */
  accountCode: text(30),
  debitFinAccountId: keptId,
  creditFinAccountId: keptId,
  maxDebt: money,
});
export const consigneeInput = z.strictObject({
  name: z.string().trim().min(1).max(150),
  address1: text(500),
  address2: text(500),
  regencyId: keptId,
  phone: text(30),
  fax: text(30),
  pic: text(100),
  email,
  customerId: id,
  branchId: id,
  status,
});

/** Branch scope: admins see all; others see their branches and shared rows. */
export function readable(actor: AccessActor) {
  return isAdministrator(actor)
    ? {}
    : { OR: [{ branchId: { in: actor.branchIds } }, { branchId: null }] };
}
/** Writes: non-admins may only touch rows owned by one of their branches. */
export function writableBranch(
  actor: AccessActor,
  branchId: number | null | undefined,
) {
  if (isAdministrator(actor)) return;
  if (!branchId || !actor.branchIds.includes(branchId))
    throw new IdentityError(
      "FORBIDDEN_BRANCH",
      403,
      "Pilih cabang Anda sendiri untuk data ini.",
    );
}

export async function listParties(
  actor: AccessActor,
  kind: PartyKind,
  params: { search?: string; page?: number } = {},
) {
  assertPermission(actor, "view", kind);
  const page = Math.max(1, Math.floor(params.page ?? 1));
  const search = params.search?.trim().slice(0, 100);
  const where = {
    deletedAt: null,
    ...readable(actor),
    ...(search
      ? { name: { contains: search, mode: "insensitive" as const } }
      : {}),
  };
  const paging = {
    orderBy: [{ name: "asc" as const }, { id: "asc" as const }],
    skip: (page - 1) * PARTY_PAGE_SIZE,
    take: PARTY_PAGE_SIZE,
  };
  if (kind === "customer") {
    const [rows, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        ...paging,
        include: {
          branch: { select: { name: true } },
          marketingPerson: { select: { name: true } },
          taxProfile: true,
        },
      }),
      prisma.customer.count({ where }),
    ]);
    return {
      kind,
      page,
      total,
      pages: Math.max(1, Math.ceil(total / PARTY_PAGE_SIZE)),
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        values: {
          name: r.name,
          address: r.address,
          phone: r.phone,
          contactPerson: r.contactPerson,
          email: r.email,
          regencyId: r.regencyId,
          fax: r.fax,
          branchId: r.branchId,
          marketingPersonId: r.marketingPersonId,
          termId: r.termId,
          podRequired: r.podRequired === null ? "" : r.podRequired ? "1" : "0",
          costTypeId: r.costTypeId,
          status: r.status,
          whatsAppNotificationEnabled: r.whatsAppNotificationEnabled
            ? "Y"
            : "N",
          taxNumber: r.taxProfile?.taxNumber ?? null,
          taxName: r.taxProfile?.registeredName ?? null,
          taxAddress1: r.taxProfile?.address1 ?? null,
          taxAddress2: r.taxProfile?.address2 ?? null,
          taxCity: r.taxProfile?.city ?? null,
          taxPostalCode: r.taxProfile?.postalCode ?? null,
          accountCode: r.accountCode,
          debitFinAccountId: r.debitFinAccountId,
          creditFinAccountId: r.creditFinAccountId,
          maxDebt: r.maxDebt?.toString() ?? null,
        },
        // Provider list: Cust. ID, Nama, Akun, No. Telp, Nama Kontak,
        // Marketing, Cabang, Status.
        columns: [
          String(r.id),
          r.name,
          r.accountCode,
          r.phone,
          r.contactPerson,
          r.marketingPerson?.name ?? null,
          r.branch?.name ?? "Semua cabang",
          r.status === "ACTIVE" ? "ON" : "OFF",
        ],
      })),
    };
  }
  const [rows, total] = await Promise.all([
    prisma.consignee.findMany({
      where,
      ...paging,
      include: {
        branch: { select: { name: true } },
        customer: { select: { name: true } },
        regency: { select: { name: true } },
      },
    }),
    prisma.consignee.count({ where }),
  ]);
  return {
    kind,
    page,
    total,
    pages: Math.max(1, Math.ceil(total / PARTY_PAGE_SIZE)),
    items: rows.map((r) => ({
      id: r.id,
      name: r.name,
      values: {
        name: r.name,
        address1: r.address1,
        address2: r.address2,
        regencyId: r.regencyId,
        phone: r.phone,
        fax: r.fax,
        pic: r.pic,
        email: r.email,
        customerId: r.customerId,
        branchId: r.branchId,
        status: r.status,
      },
      columns: [
        r.name,
        [r.address1, r.address2].filter(Boolean).join(", ") || null,
        r.regency?.name ?? null,
        r.phone,
        r.pic,
        r.customer?.name ?? null,
        r.branch?.name ?? "Semua cabang",
        r.status === "ACTIVE" ? "ON" : "OFF",
      ],
    })),
  };
}

/**
 * Choices for the party form of one tab only, limited to what the actor may
 * reference. Callers skip this entirely when the actor cannot create/update.
 */
export async function partyOptions(actor: AccessActor, kind: PartyKind) {
  const admin = isAdministrator(actor);
  const active = { deletedAt: null, status: "ACTIVE" as const };
  const pick = { id: true, name: true } as const;
  const byName = { name: "asc" as const };
  const branches = prisma.branch.findMany({
    where: { ...active, ...(admin ? {} : { id: { in: actor.branchIds } }) },
    select: pick,
    orderBy: byName,
  });
  const regencies = prisma.regency.findMany({
    where: active,
    select: pick,
    orderBy: byName,
    take: 1000,
  });
  const none = { marketing: [], terms: [], costTypes: [], accounts: [] };
  if (kind === "consignee") {
    const [b, r, customers] = await Promise.all([
      branches,
      regencies,
      prisma.customer.findMany({
        where: { deletedAt: null, status: "ACTIVE", ...readable(actor) },
        select: pick,
        orderBy: byName,
        take: 1000,
      }),
    ]);
    return { ...none, branches: b, regencies: r, customers };
  }
  const [b, r, marketing, terms, costTypes, accounts] = await Promise.all([
    branches,
    regencies,
    prisma.marketingPerson.findMany({
      where: { ...active, ...readable(actor) },
      select: pick,
      orderBy: byName,
      take: 1000,
    }),
    prisma.term.findMany({ where: active, select: pick, orderBy: byName }),
    prisma.costType.findMany({ where: active, select: pick, orderBy: byName }),
    prisma.finAccount
      .findMany({
        where: { deletedAt: null, active: true },
        select: { id: true, code: true, name: true },
        orderBy: { code: "asc" },
        take: 2000,
      })
      .then((rows) =>
        rows.map((a) => ({ id: a.id, name: `${a.code} | ${a.name}` })),
      ),
  ]);
  return {
    branches: b,
    regencies: r,
    marketing,
    terms,
    costTypes,
    accounts,
    customers: [],
  };
}

export async function saveParty(
  actor: AccessActor,
  kind: PartyKind,
  input: unknown,
  existingId?: number,
) {
  assertPermission(actor, existingId ? "update" : "create", kind);
  return prisma.$transaction(async (tx) => {
    if (existingId) {
      const current =
        kind === "customer"
          ? await tx.customer.findFirst({
              where: { id: existingId, deletedAt: null },
              select: { branchId: true },
            })
          : await tx.consignee.findFirst({
              where: { id: existingId, deletedAt: null },
              select: { branchId: true },
            });
      if (!current)
        throw new IdentityError("NOT_FOUND", 404, "Data tidak ditemukan.");
      writableBranch(actor, current.branchId);
    }
    if (kind === "customer") {
      const data = customerInput.parse(input);
      writableBranch(actor, data.branchId);
      if (
        data.marketingPersonId &&
        !(await tx.marketingPerson.findFirst({
          where: {
            id: data.marketingPersonId,
            deletedAt: null,
            ...readable(actor),
          },
        }))
      )
        throw new IdentityError(
          "FORBIDDEN_BRANCH",
          403,
          "Marketing tidak tersedia.",
        );
      for (const [value, model] of [
        [data.termId, tx.term],
        [data.costTypeId, tx.costType],
        [data.regencyId, tx.regency],
      ] as const)
        if (
          value &&
          !(await (
            model as unknown as {
              findFirst: (a: unknown) => Promise<unknown>;
            }
          ).findFirst({
            where: { id: value, deletedAt: null, status: "ACTIVE" },
          }))
        )
          throw new IdentityError(
            "INVALID",
            400,
            "Pilihan master tidak aktif.",
          );
      for (const account of [data.debitFinAccountId, data.creditFinAccountId])
        if (
          account &&
          !(await tx.finAccount.findFirst({
            where: { id: account, deletedAt: null, active: true },
          }))
        )
          throw new IdentityError(
            "INVALID",
            400,
            "Akun perkiraan tidak aktif.",
          );
      const values = {
        name: data.name,
        address: data.address ?? null,
        phone: data.phone ?? null,
        contactPerson: data.contactPerson ?? null,
        email: data.email ?? null,
        ...(data.regencyId !== undefined ? { regencyId: data.regencyId } : {}),
        ...(data.fax !== undefined ? { fax: data.fax } : {}),
        branchId: data.branchId ?? null,
        marketingPersonId: data.marketingPersonId ?? null,
        termId: data.termId ?? null,
        costTypeId: data.costTypeId ?? null,
        ...(data.podRequired !== undefined
          ? { podRequired: data.podRequired }
          : {}),
        ...(data.status ? { status: data.status } : {}),
        ...(data.accountCode !== undefined
          ? { accountCode: data.accountCode }
          : {}),
        ...(data.debitFinAccountId !== undefined
          ? { debitFinAccountId: data.debitFinAccountId }
          : {}),
        ...(data.creditFinAccountId !== undefined
          ? { creditFinAccountId: data.creditFinAccountId }
          : {}),
        ...(data.maxDebt !== undefined ? { maxDebt: data.maxDebt } : {}),
        // Only change WA Notif when the form sent it; new customers start
        // with notifications off.
        ...(data.whatsAppNotificationEnabled !== undefined
          ? { whatsAppNotificationEnabled: data.whatsAppNotificationEnabled }
          : existingId
            ? {}
            : { whatsAppNotificationEnabled: false }),
      };
      const saved = existingId
        ? await tx.customer.update({ where: { id: existingId }, data: values })
        : await tx.customer.create({ data: values });
      // Provider Akun is filled automatically (CUSTnnnn) when left blank.
      if (!saved.accountCode)
        await tx.customer.update({
          where: { id: saved.id },
          data: { accountCode: customerAccountCode(saved.id) },
        });
      const tax = {
        taxNumber: data.taxNumber,
        registeredName: data.taxName,
        address1: data.taxAddress1,
        address2: data.taxAddress2,
        city: data.taxCity,
        postalCode: data.taxPostalCode,
      };
      // Only touch the NPWP tab when the form sent it.
      if (Object.values(tax).some((v) => v !== undefined)) {
        const fields = Object.fromEntries(
          Object.entries(tax).map(([k, v]) => [k, v ?? null]),
        );
        await tx.customerTaxProfile.upsert({
          where: { customerId: saved.id },
          create: { customerId: saved.id, ...fields },
          update: { ...fields, deletedAt: null },
        });
      }
      return saved;
    }
    const data = consigneeInput.parse(input);
    writableBranch(actor, data.branchId);
    if (
      data.customerId &&
      !(await tx.customer.findFirst({
        where: { id: data.customerId, deletedAt: null, ...readable(actor) },
      }))
    )
      throw new IdentityError(
        "FORBIDDEN_BRANCH",
        403,
        "Customer tidak tersedia.",
      );
    if (
      data.regencyId &&
      !(await tx.regency.findFirst({
        where: { id: data.regencyId, deletedAt: null, status: "ACTIVE" },
      }))
    )
      throw new IdentityError("INVALID", 400, "Pilihan master tidak aktif.");
    const values = {
      name: data.name,
      address1: data.address1 ?? null,
      ...(data.address2 !== undefined
        ? { address2: data.address2 ?? null }
        : {}),
      ...(data.regencyId !== undefined
        ? { regencyId: data.regencyId ?? null }
        : {}),
      phone: data.phone ?? null,
      ...(data.fax !== undefined ? { fax: data.fax ?? null } : {}),
      pic: data.pic ?? null,
      ...(data.email !== undefined ? { email: data.email ?? null } : {}),
      customerId: data.customerId ?? null,
      branchId: data.branchId ?? null,
      ...(data.status ? { status: data.status } : {}),
    };
    return existingId
      ? tx.consignee.update({ where: { id: existingId }, data: values })
      : tx.consignee.create({ data: values });
  });
}

/** Soft delete; historical transactions keep their customer reference. */
export async function deleteParty(
  actor: AccessActor,
  kind: PartyKind,
  id: number,
) {
  assertPermission(actor, "delete", kind);
  return prisma.$transaction(async (tx) => {
    const current =
      kind === "customer"
        ? await tx.customer.findFirst({
            where: { id, deletedAt: null },
            select: { branchId: true },
          })
        : await tx.consignee.findFirst({
            where: { id, deletedAt: null },
            select: { branchId: true },
          });
    if (!current)
      throw new IdentityError("NOT_FOUND", 404, "Data tidak ditemukan.");
    writableBranch(actor, current.branchId);
    const deletedAt = new Date();
    if (kind === "customer")
      await tx.customer.update({ where: { id }, data: { deletedAt } });
    else await tx.consignee.update({ where: { id }, data: { deletedAt } });
  });
}
