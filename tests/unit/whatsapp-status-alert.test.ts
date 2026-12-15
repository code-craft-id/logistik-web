import { beforeEach, describe, expect, it, vi } from "vitest";

const db = {
  company: { findFirst: vi.fn() },
  branch: { findFirst: vi.fn() },
};
vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("server-only", () => ({}));
const { whatsappAlert, resetWhatsAppAlertCache } = await import(
  "../../src/features/whatsapp/server/status-alert"
);

const actor = (admin: boolean) => ({
  id: 1,
  status: "ACTIVE",
  branchIds: [],
  group: {
    id: 1,
    name: "G",
    status: "ACTIVE",
    deletedAt: null,
    permissions: admin ? [{ resource: "system_admin", action: "manage" }] : [],
  },
});
const configured = () => ({ state: "configured" }) as never;
const gateway = (status: string | Error) =>
  ({
    session: vi.fn(async () => {
      if (status instanceof Error) throw status;
      return { branchId: 3, status, phoneNumber: null };
    }),
  }) as never;

beforeEach(() => {
  resetWhatsAppAlertCache();
  db.company.findFirst.mockResolvedValue({
    whatsappMode: "COMPANY",
    whatsappSenderBranchId: 3,
  });
  db.branch.findFirst.mockResolvedValue({ id: 3, name: "JAKARTA" });
});

describe("WhatsApp bell alert", () => {
  it("warns administrators when the company number is logged out", async () => {
    expect(
      await whatsappAlert(actor(true), gateway("disconnected"), configured),
    ).toEqual({ branchName: "JAKARTA", reason: "disconnected" });
  });

  it("stays silent when connected, for non-admins, or without a gateway", async () => {
    expect(
      await whatsappAlert(actor(true), gateway("connected"), configured),
    ).toBeNull();
    resetWhatsAppAlertCache();
    expect(
      await whatsappAlert(actor(false), gateway("disconnected"), configured),
    ).toBeNull();
    expect(
      await whatsappAlert(
        actor(true),
        gateway("disconnected"),
        () => ({ state: "not_configured" }) as never,
      ),
    ).toBeNull();
  });

  it("reports an unreachable gateway and caches for a minute", async () => {
    let t = 0;
    const g = gateway(new Error("down"));
    expect(await whatsappAlert(actor(true), g, configured, () => t)).toEqual({
      branchName: "JAKARTA",
      reason: "unreachable",
    });
    t = 30_000;
    await whatsappAlert(actor(true), g, configured, () => t);
    expect(
      (g as unknown as { session: { mock: { calls: unknown[] } } }).session.mock
        .calls,
    ).toHaveLength(1);
  });
});
