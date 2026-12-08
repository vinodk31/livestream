import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import type { RsvpInput, RsvpView } from "@/lib/validation/rsvp";
import { getDb } from "../db";
import { streamInvites, streams } from "../db/schema";

export class RsvpError extends Error {
  constructor(public code: "closed" | "not_found") {
    super(code);
  }
}

/** Saves a guest's RSVP. The caller has already proven the invite belongs to this browser. */
export async function submitRsvp(streamId: string, inviteId: string, input: RsvpInput): Promise<RsvpView> {
  const db = getDb();
  const [stream] = await db.select({ rsvpEnabled: streams.rsvpEnabled }).from(streams).where(eq(streams.id, streamId)).limit(1);
  if (!stream) throw new RsvpError("not_found");
  if (!stream.rsvpEnabled) throw new RsvpError("closed");
  const [row] = await db
    .update(streamInvites)
    .set({ rsvp: input.response, rsvpPartySize: input.partySize, rsvpNote: input.note, rsvpAt: new Date() })
    .where(and(eq(streamInvites.id, inviteId), eq(streamInvites.streamId, streamId), isNull(streamInvites.revokedAt)))
    .returning({ rsvp: streamInvites.rsvp, partySize: streamInvites.rsvpPartySize, note: streamInvites.rsvpNote });
  if (!row?.rsvp) throw new RsvpError("not_found");
  return { response: row.rsvp, partySize: row.partySize, note: row.note };
}

export type RsvpSummary = { yes: number; maybe: number; no: number; pending: number; watchingCount: number };

/** Headcount for the host: answers plus how many people the "yes" guests are bringing. */
export function summarizeRsvps(guests: { rsvp: RsvpView["response"] | null; rsvpPartySize: number | null; revokedAt: Date | null }[]): RsvpSummary {
  const s: RsvpSummary = { yes: 0, maybe: 0, no: 0, pending: 0, watchingCount: 0 };
  for (const g of guests) {
    if (g.revokedAt) continue;
    if (!g.rsvp) s.pending++;
    else s[g.rsvp]++;
    if (g.rsvp === "yes") s.watchingCount += g.rsvpPartySize ?? 1;
  }
  return s;
}
