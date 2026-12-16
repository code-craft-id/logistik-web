import { describe, expect, it } from "vitest";
import {
  fallbackLandingContent,
  phoneHref,
  serviceSchema,
  settingsSchema,
  stepSchema,
} from "../../src/features/landing/content";

describe("landing content", () => {
  it("accepts the fallback settings", () => {
    expect(
      settingsSchema.safeParse(fallbackLandingContent.settings).success,
    ).toBe(true);
  });

  it("rejects a WhatsApp number without the country code and non-https links", () => {
    const result = settingsSchema.safeParse({
      ...fallbackLandingContent.settings,
      whatsappNumber: "08131600668",
      rateUrl: "http://example.com",
    });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toContain("whatsappNumber");
    expect(fields).toContain("rateUrl");
  });

  it("turns form text into a clean service", () => {
    const result = serviceSchema.parse({
      name: " Trucking ",
      slug: "Trucking",
      summary: "Door-to-door.",
      details: "Carter truk\r\n\n  Wingbox  \n",
      icon: "truck",
      sortOrder: "20",
      isActive: "on",
    });
    expect(result).toEqual({
      name: "Trucking",
      slug: "trucking",
      summary: "Door-to-door.",
      details: ["Carter truk", "Wingbox"],
      icon: "truck",
      sortOrder: 20,
      isActive: true,
    });
  });

  it("rejects a bad anchor, an unknown icon and too many details", () => {
    const result = serviceSchema.safeParse({
      name: "Cargo",
      slug: "cargo laut",
      summary: "Volume besar.",
      details: Array.from({ length: 9 }, (_, i) => `Baris ${i}`).join("\n"),
      icon: "rocket",
      sortOrder: "1",
    });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["slug", "details", "icon"]));
  });

  it("treats an unticked checkbox as hidden", () => {
    const step = stepSchema.parse({
      title: "Pilih layanan",
      description: "Tentukan layanan.",
      sortOrder: "0",
    });
    expect(step.isActive).toBe(false);
  });

  it("builds tel: links with the Indonesian country code", () => {
    expect(phoneHref("0813-1600-668")).toBe("tel:+628131600668");
    expect(phoneHref("+62 21 555 0101")).toBe("tel:+62215550101");
  });
});
