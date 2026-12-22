import { describe, expect, it } from "vitest";
import {
  CORE_FLOW_HREFS,
  CORE_FLOW_STEPS,
  coreFlowStep,
  isCoreFlowHref,
} from "@/components/shell/core-flow";
import { legacyMenu } from "@/components/shell/legacy-menu";

type MenuNode = { href?: string; children?: readonly MenuNode[] };
const hrefs = (nodes: readonly MenuNode[]): string[] =>
  nodes.flatMap((node) => [
    ...(node.href ? [node.href] : []),
    ...hrefs(node.children ?? []),
  ]);

describe("nomor langkah alur harian di menu", () => {
  it("hanya memberi nomor pada menu yang benar-benar ada di menu", () => {
    const all = new Set(hrefs(legacyMenu as readonly MenuNode[]));
    for (const href of CORE_FLOW_HREFS) expect(all.has(href)).toBe(true);
  });

  it("memberi nomor 1 sampai 8 tanpa celah dan tanpa ganda", () => {
    const steps = [...CORE_FLOW_STEPS.values()].sort((a, b) => a - b);
    expect(steps).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("mengurutkan sesuai alur harian, dari Booking sampai Invoice", () => {
    expect(
      [...CORE_FLOW_STEPS.entries()]
        .sort(([, a], [, b]) => a - b)
        .map(([href]) => href),
    ).toEqual([
      "/bookings",
      "/transactions",
      "/manifest",
      "/delivery-sheets",
      "/customer-service/status-pengantaran",
      "/pod-returns",
      "/cod",
      "/finance/invoices",
    ]);
  });

  it("tidak memberi nomor pada laporan, master data atau href kosong", () => {
    expect(coreFlowStep("/bookings")).toBe(1);
    expect(coreFlowStep("/finance/invoices")).toBe(8);
    expect(isCoreFlowHref("/courier-reports")).toBe(false);
    expect(isCoreFlowHref("/vendor")).toBe(false);
    expect(coreFlowStep(undefined)).toBeUndefined();
  });
});
