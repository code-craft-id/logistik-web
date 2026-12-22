import { describe, expect, it } from "vitest";
import { CORE_FLOW_HREFS, isCoreFlowHref } from "@/components/shell/core-flow";
import { legacyMenu } from "@/components/shell/legacy-menu";

type MenuNode = { href?: string; children?: readonly MenuNode[] };
const hrefs = (nodes: readonly MenuNode[]): string[] =>
  nodes.flatMap((node) => [
    ...(node.href ? [node.href] : []),
    ...hrefs(node.children ?? []),
  ]);

describe("penanda menu inti (~)", () => {
  it("hanya menandai menu yang benar-benar ada di menu", () => {
    const all = new Set(hrefs(legacyMenu as readonly MenuNode[]));
    for (const href of CORE_FLOW_HREFS) expect(all.has(href)).toBe(true);
  });

  it("menandai alur harian dan bukan laporan atau master data", () => {
    expect(isCoreFlowHref("/bookings")).toBe(true);
    expect(isCoreFlowHref("/manifest")).toBe(true);
    expect(isCoreFlowHref("/finance/invoices")).toBe(true);
    expect(isCoreFlowHref("/courier-reports")).toBe(false);
    expect(isCoreFlowHref("/vendor")).toBe(false);
    expect(isCoreFlowHref(undefined)).toBe(false);
  });
});
