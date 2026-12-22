export const MANIFEST_STATUS = {
  DRAFT: "Draft",
  LOADED: "Loaded",
  IN_TRANSIT: "In Transit",
  ARRIVED: "Arrived",
  DELIVERED: "Delivered",
  CLOSED: "Closed",
} as const;

export type ManifestStatus =
  (typeof MANIFEST_STATUS)[keyof typeof MANIFEST_STATUS];

export const ALLOWED_MANIFEST_TRANSITIONS: Record<string, string[]> = {
  [MANIFEST_STATUS.DRAFT]: [MANIFEST_STATUS.LOADED],
  [MANIFEST_STATUS.LOADED]: [MANIFEST_STATUS.IN_TRANSIT],
  [MANIFEST_STATUS.IN_TRANSIT]: [MANIFEST_STATUS.ARRIVED],
  [MANIFEST_STATUS.ARRIVED]: [
    MANIFEST_STATUS.DELIVERED,
    MANIFEST_STATUS.CLOSED,
  ],
  [MANIFEST_STATUS.DELIVERED]: [MANIFEST_STATUS.CLOSED],
  [MANIFEST_STATUS.CLOSED]: [],
};

export function canTransitionManifestStatus(
  current: string,
  next: string,
): boolean {
  const allowed = ALLOWED_MANIFEST_TRANSITIONS[current] || [];
  return allowed.includes(next);
}

/** Every manifest status, in flow order. */
export const MANIFEST_STATUSES = Object.values(MANIFEST_STATUS);

export function isManifestStatus(value: string): value is ManifestStatus {
  return (MANIFEST_STATUSES as string[]).includes(value);
}

/** Button text for moving a manifest into each status. */
export const MANIFEST_STATUS_ACTION: Record<ManifestStatus, string> = {
  [MANIFEST_STATUS.DRAFT]: "Draft",
  [MANIFEST_STATUS.LOADED]: "Muat (Loaded)",
  [MANIFEST_STATUS.IN_TRANSIT]: "Berangkat (In Transit)",
  [MANIFEST_STATUS.ARRIVED]: "Tiba (Arrived)",
  [MANIFEST_STATUS.DELIVERED]: "Terkirim (Delivered)",
  [MANIFEST_STATUS.CLOSED]: "Tutup manifest (Closed)",
};

/** Statuses a manifest may move to next, following the transition rules. */
export function nextManifestStatuses(current: string): ManifestStatus[] {
  return (ALLOWED_MANIFEST_TRANSITIONS[current] ?? []).filter(isManifestStatus);
}

/**
 * Which manifest branch may make the move: the sending side (owner or
 * origin) loads and dispatches, the receiving side (owner or destination)
 * marks arrival, delivery and closing.
 */
export function manifestStatusSide(next: string): "ORIGIN" | "DESTINATION" {
  return next === MANIFEST_STATUS.LOADED || next === MANIFEST_STATUS.IN_TRANSIT
    ? "ORIGIN"
    : "DESTINATION";
}
