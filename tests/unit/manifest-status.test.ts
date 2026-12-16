import { describe, expect, it } from "vitest";
import {
  canTransitionManifestStatus,
  isManifestStatus,
  MANIFEST_STATUS_ACTION,
  MANIFEST_STATUSES,
  manifestStatusSide,
  nextManifestStatuses,
} from "@/features/shipments/manifest-status";

describe("manifest status rules", () => {
  it("offers one step at a time from Draft to Closed", () => {
    expect(nextManifestStatuses("Draft")).toEqual(["Loaded"]);
    expect(nextManifestStatuses("Loaded")).toEqual(["In Transit"]);
    expect(nextManifestStatuses("In Transit")).toEqual(["Arrived"]);
    expect(nextManifestStatuses("Arrived")).toEqual(["Delivered", "Closed"]);
    expect(nextManifestStatuses("Delivered")).toEqual(["Closed"]);
    expect(nextManifestStatuses("Closed")).toEqual([]);
    expect(nextManifestStatuses("Unknown")).toEqual([]);
  });

  it("refuses skipped and backward steps", () => {
    expect(canTransitionManifestStatus("Draft", "In Transit")).toBe(false);
    expect(canTransitionManifestStatus("Arrived", "Loaded")).toBe(false);
    expect(canTransitionManifestStatus("Closed", "Draft")).toBe(false);
  });

  it("splits sending and receiving steps between branches", () => {
    expect(manifestStatusSide("Loaded")).toBe("ORIGIN");
    expect(manifestStatusSide("In Transit")).toBe("ORIGIN");
    expect(manifestStatusSide("Arrived")).toBe("DESTINATION");
    expect(manifestStatusSide("Closed")).toBe("DESTINATION");
  });

  it("labels every status and rejects unknown ones", () => {
    for (const s of MANIFEST_STATUSES)
      expect(MANIFEST_STATUS_ACTION[s]).toBeTruthy();
    expect(isManifestStatus("Loaded")).toBe(true);
    expect(isManifestStatus("loaded")).toBe(false);
  });
});
