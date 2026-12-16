import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/db";
import {
  fallbackLandingContent,
  isLandingIcon,
  type LandingContent,
} from "../content";

export const LANDING_CACHE_TAG = "landing-content";

/**
 * Public content for /landing: only active, not deleted rows, in order.
 * Cached; saving in the admin page refreshes it at once.
 */
export async function getLandingContent(): Promise<LandingContent> {
  "use cache";
  cacheTag(LANDING_CACHE_TAG);
  const content = await readLandingContent();
  // Retry soon after a failed read rather than keeping the fallback for hours.
  if (content) cacheLife("hours");
  else cacheLife("minutes");
  return content ?? fallbackLandingContent;
}

async function readLandingContent(): Promise<LandingContent | null> {
  try {
    const [settings, services, steps] = await Promise.all([
      prisma.landingSetting.findUnique({ where: { id: 1 } }),
      prisma.landingService.findMany({
        where: { deletedAt: null, isActive: true },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      }),
      prisma.landingStep.findMany({
        where: { deletedAt: null, isActive: true },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      }),
    ]);
    if (!settings) return null;
    const { id: _id, createdAt: _c, updatedAt: _u, ...text } = settings;
    return {
      settings: text,
      services: services.map((service) => ({
        id: service.id,
        name: service.name,
        slug: service.slug,
        summary: service.summary,
        details: service.details,
        icon: isLandingIcon(service.icon) ? service.icon : "package",
      })),
      steps: steps.map(({ id, title, description }) => ({
        id,
        title,
        description,
      })),
    };
  } catch (error) {
    console.warn(
      "Landing content unreadable, showing built-in text:",
      error instanceof Error ? error.name : "unknown error",
    );
    return null;
  }
}

/** Everything the admin page edits, deleted rows excluded. */
export async function getLandingAdminData() {
  const [settings, services, steps] = await Promise.all([
    prisma.landingSetting.findUnique({ where: { id: 1 } }),
    prisma.landingService.findMany({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
    prisma.landingStep.findMany({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
  ]);
  return { settings, services, steps };
}
