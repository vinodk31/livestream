/**
 * Plan limits. Enforced on the server (going live, guest emails, recording downloads) and shown in the UI.
 * Prices live in `@/lib/pricing`.
 */
export const PLANS = {
  free: {
    name: "Free",
    maxConcurrentViewers: 40,
    monthlyStreamHours: 10,
    maxStreams: 20,
    recordingRetentionDays: 7,
    maxGuestsPerStream: 100,
    maxCohostsPerStream: 1,
    /** Invitation and "we're live" emails. Links and WhatsApp work on every plan. */
    emailInvites: false,
    /** Saving the recording as a file. Watching the replay online works on every plan. */
    recordingDownload: false,
  },
  basic: {
    name: "Basic",
    maxConcurrentViewers: 60,
    monthlyStreamHours: 30,
    maxStreams: 100,
    recordingRetentionDays: 30,
    maxGuestsPerStream: 300,
    maxCohostsPerStream: 2,
    emailInvites: true,
    recordingDownload: false,
  },
  plus: {
    name: "Plus",
    maxConcurrentViewers: 300,
    monthlyStreamHours: 100,
    maxStreams: 500,
    recordingRetentionDays: 90,
    maxGuestsPerStream: 2000,
    maxCohostsPerStream: 5,
    emailInvites: true,
    recordingDownload: true,
  },
} as const;

export type PlanId = keyof typeof PLANS;
export type Plan = (typeof PLANS)[PlanId];
export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

/**
 * The plan a user actually has right now. Event passes are a paid plan with an end date;
 * once it passes, the account is back on Free (nothing is deleted).
 */
export function effectivePlanId(
  row: { plan: PlanId; planExpiresAt?: Date | string | null } | null | undefined,
  now = new Date(),
): PlanId {
  if (!row) return "free";
  if (row.planExpiresAt && new Date(row.planExpiresAt) <= now) return "free";
  return row.plan;
}

export function planFor(row: Parameters<typeof effectivePlanId>[0], now?: Date): Plan {
  return PLANS[effectivePlanId(row, now)];
}
