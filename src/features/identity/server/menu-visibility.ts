import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/db";

/** Menu keys set to Tampil=N. One small indexed query per request, shared via cache. */
export const hiddenMenuKeys = cache(
  async (): Promise<ReadonlySet<string>> =>
    new Set(
      (
        await prisma.menuVisibility.findMany({
          where: { visible: false },
          select: { menuKey: true },
        })
      ).map((row) => row.menuKey),
    ),
);
