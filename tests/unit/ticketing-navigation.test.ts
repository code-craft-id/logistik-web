import { describe, expect, it } from "vitest";
import { accessibleNavigation } from "../../src/components/shell/accessible-navigation";
import {
  type AccessActor,
  permissionResources,
  validPermission,
} from "../../src/features/identity/permissions";

describe("implemented ticket navigation", () => {
  it("lists Ticketing after delivery without changing its supported grants", () => {
    const resources = permissionResources.map(
      (entry) => entry.resource as string,
    );
    expect(resources.indexOf("ticket")).toBeGreaterThan(
      resources.indexOf("delivery"),
    );
    expect(resources.indexOf("ticket")).toBeGreaterThan(
      resources.indexOf("system_admin"),
    );
    expect(validPermission({ resource: "ticket", action: "view" })).toBe(true);
    expect(validPermission({ resource: "ticket", action: "create" })).toBe(
      true,
    );
    expect(validPermission({ resource: "ticket", action: "update" })).toBe(
      false,
    );
    expect(validPermission({ resource: "ticket", action: "delete" })).toBe(
      false,
    );
  });
  // Ticketing is temporarily off the menu (owner); since 2026-12-03 signed-in
  // users get only the primary menu, so a view grant no longer adds it via More.
  it("keeps Ticketing off the menu with or without a view grant", () => {
    const actor: AccessActor = {
      id: 1,
      status: "ACTIVE",
      branchIds: [10],
      group: {
        id: 1,
        name: "FAKE",
        status: "ACTIVE",
        deletedAt: null,
        permissions: [{ resource: "ticket", action: "view" }],
      },
    };
    expect(JSON.stringify(accessibleNavigation(actor))).not.toContain(
      '"href":"/ticketting"',
    );
    if (!actor.group) throw new Error("Missing fixture group");
    actor.group.permissions = [];
    expect(JSON.stringify(accessibleNavigation(actor))).not.toContain(
      '"href":"/ticketting"',
    );
  });
});
