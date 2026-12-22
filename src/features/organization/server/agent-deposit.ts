import "server-only";

import { z } from "zod";
import {
  account,
  activeBranch,
  journal,
} from "@/features/finance/server/accounting";
import { nonControlAccounts } from "@/features/finance/server/akunting";
import {
  type AccessActor,
  isAdministrator,
  permits,
  permitsBranch,
} from "@/features/identity/permissions";
import {
  assertPermission,
  IdentityError,
  loadAccessActor,
} from "@/features/identity/server/access";
import { ModulError } from "@/features/modul/server/common";
import { destroyImage, uploadWebp } from "@/lib/cloudinary";
import { businessDateString } from "@/lib/date/business-date";
import { prisma } from "@/lib/db";
import { Prisma } from "@/lib/db/generated/client";

/**
 * Agent deposit and commission (D-41, owner decision 2026-11-24):
 * - an AWB for an agent charges Grand Total minus commission, where
 *   commission = commissionRate % x Grand Total (rounded to whole rupiah);
 *   the AWB is refused when the deposit is too low;
 * - voiding that AWB refunds exactly what was charged;
 * - Debit Saldo (top up) adds to the deposit only after a second user
 *   approves a request with its transfer proof, and posts the journal.
 * Every change is one AgentDepositMovement row (History Deposit Agent).
 */
type Tx = Prisma.TransactionClient;
const D = Prisma.Decimal;

async function lockAgent(tx: Tx, agentId: number) {
  const [row] = await tx.$queryRaw<
    {
      id: number;
      branch_id: number;
      balance: string;
      commission_rate: string;
      status: string;
    }[]
  >`SELECT id, branch_id, balance::text, commission_rate::text, status::text
    FROM agents WHERE id = ${agentId} AND deleted_at IS NULL FOR UPDATE`;
  return row ?? null;
}

/** Commission in whole rupiah: rate % x Grand Total, half up. */
export function agentCommission(
  grandTotal: Prisma.Decimal,
  ratePercent: Prisma.Decimal,
) {
  return grandTotal
    .mul(ratePercent)
    .div(100)
    .toDecimalPlaces(0, D.ROUND_HALF_UP);
}

/** Inside the AWB create transaction: charge the agent's deposit. */
export async function chargeAgentForAwb(
  tx: Tx,
  actor: AccessActor,
  awb: {
    id: number;
    agentId: number | null;
    biaya: Prisma.Decimal | null;
    awbNo: string | null;
  },
) {
  if (!awb.agentId) return;
  const agent = await lockAgent(tx, awb.agentId);
  if (!agent || agent.status !== "ACTIVE")
    throw new ModulError("Agen tidak ditemukan atau tidak aktif.");
  if (!permitsBranch(actor, agent.branch_id))
    throw new ModulError("Agen bukan dari cabang Anda.");
  const total = awb.biaya ?? new D(0);
  const commission = agentCommission(total, new D(agent.commission_rate));
  const charge = total.sub(commission);
  const before = new D(agent.balance);
  if (before.lt(charge))
    throw new ModulError(
      `Saldo deposit agen tidak cukup (saldo Rp ${before.toFixed(0)}, dibutuhkan Rp ${charge.toFixed(0)}). Minta admin melakukan Debit Saldo.`,
    );
  const after = before.sub(charge);
  await tx.agent.update({ where: { id: agent.id }, data: { balance: after } });
  await tx.agentDepositMovement.create({
    data: {
      agentId: agent.id,
      kind: "AWB",
      transactionId: awb.id,
      balanceBefore: before,
      amount: total.neg(),
      commission,
      balanceAfter: after,
      note: `AWB ${awb.awbNo ?? awb.id}`,
      createdById: actor.id,
    },
  });
}

/** Inside the void transaction: refund what the AWB charged, once. */
export async function refundAgentForAwb(
  tx: Tx,
  actor: AccessActor,
  transactionId: number,
) {
  const charged = await tx.agentDepositMovement.findUnique({
    where: { transactionId_kind: { transactionId, kind: "AWB" } },
  });
  if (!charged) return;
  const agent = await lockAgent(tx, charged.agentId);
  if (!agent) return;
  const refund = charged.amount.neg().sub(charged.commission);
  const before = new D(agent.balance);
  const after = before.add(refund);
  await tx.agent.update({ where: { id: agent.id }, data: { balance: after } });
  await tx.agentDepositMovement.create({
    data: {
      agentId: agent.id,
      kind: "VOID",
      transactionId,
      balanceBefore: before,
      amount: charged.amount.neg(),
      commission: charged.commission.neg(),
      balanceAfter: after,
      note: `Void ${charged.note ?? ""}`.trim(),
      createdById: actor.id,
    },
  });
}

const topUpInput = z.object({
  agentId: z.coerce.number().int().positive(),
  amount: z
    .string()
    .trim()
    .regex(/^\d{1,15}(\.\d{1,2})?$/, "Jumlah harus angka positif.")
    .refine((v) => Number(v) > 0, "Jumlah harus lebih dari 0."),
  reference: z
    .string("Nomor referensi bukti transfer wajib diisi.")
    .trim()
    .min(3, "Nomor referensi bukti transfer wajib diisi.")
    .max(100),
  note: z.string().trim().max(255).optional().default(""),
});

/**
 * Debit Saldo, step 1: ask to add deposit to an agent of the actor's branch,
 * with a photo of the transfer proof. The balance does not change until a
 * second user approves (decideAgentTopUp).
 */
export async function requestAgentTopUp(
  actor: AccessActor,
  raw: unknown,
  proof: File | null,
) {
  assertPermission(actor, "update", "agent");
  const parsed = topUpInput.safeParse(raw);
  if (!parsed.success)
    throw new ModulError(
      parsed.error.issues[0]?.message ?? "Isian belum valid.",
    );
  const data = parsed.data;
  if (!proof?.size) throw new ModulError("Foto bukti transfer wajib diunggah.");
  const found = await prisma.agent.findFirst({
    where: { id: data.agentId, deletedAt: null, ...agentScope(actor) },
    select: { id: true },
  });
  if (!found)
    throw new ModulError("Agen tidak ditemukan atau bukan cabang Anda.");
  const uploaded = await uploadWebp(proof, "lms/deposit");
  try {
    return await prisma.$transaction(async (tx) => {
      // One transfer proof can only be claimed once, for any agent.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(71644, hashtext(upper(${data.reference})))`;
      const used = await tx.agentDepositRequest.findFirst({
        where: {
          reference: { equals: data.reference, mode: "insensitive" },
          status: { not: "REJECTED" },
        },
        select: { id: true },
      });
      if (used)
        throw new ModulError(
          "Nomor referensi bukti transfer itu sudah dipakai permintaan lain.",
        );
      return tx.agentDepositRequest.create({
        data: {
          agentId: data.agentId,
          amount: new D(data.amount),
          reference: data.reference,
          proofUrl: uploaded.url,
          proofPublicId: uploaded.publicId,
          note: data.note || null,
          requestedById: actor.id,
        },
        select: { id: true },
      });
    });
  } catch (error) {
    await destroyImage(uploaded.publicId);
    throw error;
  }
}

const optionalId = z.coerce.number().int().positive().optional();
const decisionInput = z.object({
  id: z.coerce.number().int().positive(),
  decision: z.enum(["APPROVE", "REJECT"]),
  cashAccountId: optionalId,
  depositAccountId: optionalId,
  cashflowCategoryId: optionalId,
  decisionNote: z.string().trim().max(255).optional().default(""),
});

/**
 * Debit Saldo, step 2: finance (journal: post) who did not make the request
 * approves or rejects it. Approval posts Kas/Bank (D) against the agent
 * deposit liability account (K), then adds the balance.
 */
export async function decideAgentTopUp(actor: AccessActor, raw: unknown) {
  assertPermission(actor, "post", "journal");
  const parsed = decisionInput.safeParse(raw);
  if (!parsed.success) throw new ModulError("Isian belum valid.");
  const d = parsed.data;
  try {
    return await prisma.$transaction(async (tx) => {
      // The same global finance write locks as every journal (FIN-02).
      await tx.$executeRaw`SET LOCAL lock_timeout = '5s'`;
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock_shared(71642, 1)`;
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(71643, 1)`;
      const current = await loadAccessActor(tx, actor.id);
      assertPermission(current, "post", "journal");
      await tx.$queryRaw`SELECT id FROM agent_deposit_requests WHERE id = ${d.id} FOR UPDATE`;
      const request = await tx.agentDepositRequest.findUnique({
        where: { id: d.id },
      });
      if (!request) throw new ModulError("Permintaan tidak ditemukan.");
      const agent = await lockAgent(tx, request.agentId);
      if (!agent || !permitsBranch(current, agent.branch_id))
        throw new ModulError("Agen tidak ditemukan atau bukan cabang Anda.");
      if (request.status !== "PENDING")
        throw new ModulError("Permintaan ini sudah diputuskan.");
      if (request.requestedById === current.id)
        throw new ModulError(
          "Debit Saldo harus disetujui oleh user lain, bukan yang mengajukan.",
        );
      const decided = {
        decidedById: current.id,
        decidedAt: new Date(),
        decisionNote: d.decisionNote || null,
      };
      if (d.decision === "REJECT") {
        if (!d.decisionNote) throw new ModulError("Isi alasan penolakan.");
        await tx.agentDepositRequest.update({
          where: { id: request.id },
          data: { ...decided, status: "REJECTED" },
        });
        return { id: request.id, approved: false };
      }
      if (!d.cashAccountId || !d.depositAccountId)
        throw new ModulError(
          "Pilih akun Kas/Bank penerima dan akun hutang deposit agen.",
        );
      await activeBranch(tx, current, agent.branch_id);
      await account(tx, d.cashAccountId, "ASSET", true);
      await account(tx, d.depositAccountId, "LIABILITY", false);
      await nonControlAccounts(tx, [d.depositAccountId]);
      const amount = request.amount;
      const posted = await journal(tx, {
        branchId: agent.branch_id,
        accountingDate: businessDateString(),
        reference: `DEP-${request.id}`,
        reason: `Debit Saldo agen, bukti ${request.reference}`,
        sourceType: "AGENT_DEPOSIT",
        sourceId: request.id,
        sourceKey: `agent-deposit:${request.id}`,
        lines: [
          {
            accountId: d.cashAccountId,
            debit: amount.toFixed(2),
            cashflowCategoryId: d.cashflowCategoryId ?? null,
          },
          { accountId: d.depositAccountId, credit: amount.toFixed(2) },
        ],
      });
      const before = new D(agent.balance);
      const after = before.add(amount);
      await tx.agent.update({
        where: { id: agent.id },
        data: { balance: after },
      });
      const movement = await tx.agentDepositMovement.create({
        data: {
          agentId: agent.id,
          kind: "TOPUP",
          balanceBefore: before,
          amount,
          balanceAfter: after,
          note: `Debit Saldo, bukti ${request.reference}`.slice(0, 255),
          createdById: current.id,
        },
        select: { id: true },
      });
      await tx.agentDepositRequest.update({
        where: { id: request.id },
        data: {
          ...decided,
          status: "APPROVED",
          journalId: posted.id,
          movementId: movement.id,
        },
      });
      return { id: request.id, approved: true };
    });
  } catch (error) {
    // Finance rules (account class, closed period, branch) carry their text.
    if (error instanceof IdentityError && error.code === "CONFLICT")
      throw new ModulError(error.message);
    throw error;
  }
}

const agentScope = (actor: AccessActor): Prisma.AgentWhereInput =>
  isAdministrator(actor) ? {} : { branchId: { in: actor.branchIds } };

export async function agentChoices(actor: AccessActor) {
  return prisma.agent.findMany({
    where: { deletedAt: null, ...agentScope(actor) },
    select: {
      id: true,
      name: true,
      code: true,
      balance: true,
      commissionRate: true,
      status: true,
    },
    orderBy: { name: "asc" },
  });
}

export async function depositHistory(
  actor: AccessActor,
  agentId: number | null,
) {
  assertPermission(actor, "view", "agent");
  const agents = await agentChoices(actor);
  const agent = agents.find((a) => a.id === agentId) ?? null;
  const rows = agent
    ? await prisma.agentDepositMovement.findMany({
        where: { agentId: agent.id },
        select: {
          id: true,
          kind: true,
          balanceBefore: true,
          amount: true,
          commission: true,
          balanceAfter: true,
          note: true,
          createdAt: true,
          createdBy: { select: { name: true } },
        },
        orderBy: { id: "desc" },
        take: 500,
      })
    : [];
  return { agents, agent, rows };
}

/** Debit Saldo requests of the actor's agents: waiting ones first. */
export async function topUpRequests(
  actor: AccessActor,
  agentId: number | null,
) {
  assertPermission(actor, "view", "agent");
  const where = {
    agent: agentScope(actor),
    ...(agentId ? { agentId } : {}),
  };
  const select = {
    id: true,
    amount: true,
    reference: true,
    proofUrl: true,
    note: true,
    status: true,
    decisionNote: true,
    createdAt: true,
    requestedById: true,
    agent: { select: { name: true } },
    requestedBy: { select: { name: true } },
    decidedBy: { select: { name: true } },
  } satisfies Prisma.AgentDepositRequestSelect;
  // Every waiting request, then the latest decided ones.
  const [pending, decided] = await Promise.all([
    prisma.agentDepositRequest.findMany({
      where: { ...where, status: "PENDING" },
      select,
      orderBy: { id: "asc" },
      take: 500,
    }),
    prisma.agentDepositRequest.findMany({
      where: { ...where, status: { not: "PENDING" } },
      select,
      orderBy: { id: "desc" },
      take: 50,
    }),
  ]);
  return [...pending, ...decided];
}

/** Accounts an approver picks from; empty without the journal: post right. */
export async function topUpAccountChoices(actor: AccessActor) {
  if (!permits(actor, "post", "journal"))
    return { cash: [], deposit: [], cashflow: [] };
  const [accounts, cashflow] = await Promise.all([
    prisma.finAccount.findMany({
      where: {
        active: true,
        deletedAt: null,
        OR: [
          { kind: "ASSET", isCash: true },
          { kind: "LIABILITY", isCash: false },
        ],
      },
      select: { id: true, code: true, name: true, isCash: true },
      orderBy: { code: "asc" },
      take: 1000,
    }),
    prisma.finCategory.findMany({
      where: { kind: "CASHFLOW", active: true, deletedAt: null },
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    }),
  ]);
  return {
    cash: accounts.filter((a) => a.isCash),
    deposit: accounts.filter((a) => !a.isCash),
    cashflow,
  };
}
