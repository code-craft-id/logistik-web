import "server-only";
import {
  type AccessActor,
  isAdministrator,
} from "@/features/identity/permissions";
import { prisma } from "@/lib/db";
import { readWhatsAppGatewayConfig } from "./config";
import { createWhatsAppGateway } from "./gateway";

export type WhatsAppAlert = {
  branchName: string;
  /** Not connected: logged out, waiting for QR, or the gateway is unreachable. */
  reason: "disconnected" | "qr" | "connecting" | "unreachable";
};

const CACHE_MS = 60_000;
let cached: { at: number; value: WhatsAppAlert | null } | null = null;

/**
 * Header-bell warning for administrators when the company WhatsApp number is
 * not connected (D-34 revised). Silent while the gateway is not configured.
 * One gateway status call per minute per server process.
 */
export async function whatsappAlert(
  actor: AccessActor,
  gateway = createWhatsAppGateway(),
  readConfig = readWhatsAppGatewayConfig,
  now = Date.now,
): Promise<WhatsAppAlert | null> {
  if (!isAdministrator(actor)) return null;
  if (readConfig().state !== "configured") return null;
  if (cached && now() - cached.at < CACHE_MS) return cached.value;
  const company = await prisma.company.findFirst({
    where: { deletedAt: null },
    orderBy: { id: "asc" },
    select: { whatsappMode: true, whatsappSenderBranchId: true },
  });
  // shortcut: per-branch mode (hidden in UI) is not monitored; add a loop over branches if it comes back.
  if (!company || company.whatsappMode === "BRANCH") return null;
  const branch = await prisma.branch.findFirst({
    where: company.whatsappSenderBranchId
      ? { id: company.whatsappSenderBranchId }
      : { deletedAt: null, status: "ACTIVE" },
    orderBy: { id: "asc" },
    select: { id: true, name: true },
  });
  if (!branch) return null;
  let value: WhatsAppAlert | null;
  try {
    const session = await gateway.session(branch.id);
    value =
      session.status === "connected"
        ? null
        : { branchName: branch.name, reason: session.status };
  } catch {
    value = { branchName: branch.name, reason: "unreachable" };
  }
  cached = { at: now(), value };
  return value;
}

/** Tests only. */
export function resetWhatsAppAlertCache() {
  cached = null;
}
