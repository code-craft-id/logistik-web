"use server";

import { currentIdentity } from "@/features/identity/server/context";
import {
  type WhatsAppAlert,
  whatsappAlert,
} from "@/features/whatsapp/server/status-alert";
import {
  type PendingApprovals,
  pendingApprovals,
} from "./server/notifications";

export type BellState = PendingApprovals & { whatsapp: WhatsAppAlert | null };
const empty: BellState = { awbChanges: 0, podReturns: 0, whatsapp: null };

/** Pending approval counts and the WhatsApp warning for the header bell; empty when signed out. */
export async function pendingApprovalsAction(): Promise<BellState> {
  const current = await currentIdentity();
  if (!current) return empty;
  const [counts, whatsapp] = await Promise.all([
    pendingApprovals(current.actor).catch(() => ({
      awbChanges: 0,
      podReturns: 0,
    })),
    whatsappAlert(current.actor).catch(() => null),
  ]);
  return { ...counts, whatsapp };
}
