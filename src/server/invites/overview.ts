import "server-only";
import { and, desc, eq, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { getDb } from "../db";
import { streamInvites, streamMembers, streams, users } from "../db/schema";

export type InvitationSummary = {
  id: string;
  title: string;
  status: "idle" | "live" | "ended";
  inviteTheme: string;
  inviteMessage: string | null;
  venue: string | null;
  rsvpEnabled: boolean;
  thumbnailUrl: string | null;
  scheduledAt: Date | null;
  scheduledTz: string | null;
  hostName: string;
  isOwner: boolean;
  guests: number;
  inPerson: number;
  opened: number;
  yes: number;
  maybe: number;
  no: number;
  /** People coming, counting party sizes of "yes" replies. */
  people: number;
};

const n = (expr: ReturnType<typeof sql>) => sql<number>`coalesce(${expr}, 0)`.mapWith(Number);

/** Every event the user owns or co-hosts, with guest and RSVP counts, for the Invitations tab. */
export async function listInvitations(userId: string): Promise<InvitationSummary[]> {
  const db = getDb();
  const shared = db
    .select({ id: streamMembers.streamId })
    .from(streamMembers)
    .where(and(eq(streamMembers.userId, userId), isNotNull(streamMembers.acceptedAt)));
  const active = isNull(streamInvites.revokedAt);
  const counts = db
    .select({
      streamId: streamInvites.streamId,
      guests: sql<number>`count(*) filter (where ${active})`.as("guests"),
      inPerson: sql<number>`count(*) filter (where ${active} and ${streamInvites.attendance} = 'in_person')`.as("in_person"),
      opened: sql<number>`count(*) filter (where ${active} and ${streamInvites.firstOpenedAt} is not null)`.as("opened"),
      yes: sql<number>`count(*) filter (where ${active} and ${streamInvites.rsvp} = 'yes')`.as("yes"),
      maybe: sql<number>`count(*) filter (where ${active} and ${streamInvites.rsvp} = 'maybe')`.as("maybe"),
      no: sql<number>`count(*) filter (where ${active} and ${streamInvites.rsvp} = 'no')`.as("no"),
      people:
        sql<number>`sum(coalesce(${streamInvites.rsvpPartySize}, 1)) filter (where ${active} and ${streamInvites.rsvp} = 'yes')`.as(
          "people",
        ),
    })
    .from(streamInvites)
    .groupBy(streamInvites.streamId)
    .as("c");

  const rows = await db
    .select({
      id: streams.id,
      title: streams.title,
      status: streams.status,
      inviteTheme: streams.inviteTheme,
      inviteMessage: streams.inviteMessage,
      venue: streams.venue,
      rsvpEnabled: streams.rsvpEnabled,
      thumbnailUrl: streams.thumbnailUrl,
      scheduledAt: streams.scheduledAt,
      scheduledTz: streams.scheduledTz,
      hostId: streams.hostId,
      hostName: users.name,
      guests: n(sql`${counts.guests}`),
      inPerson: n(sql`${counts.inPerson}`),
      opened: n(sql`${counts.opened}`),
      yes: n(sql`${counts.yes}`),
      maybe: n(sql`${counts.maybe}`),
      no: n(sql`${counts.no}`),
      people: n(sql`${counts.people}`),
    })
    .from(streams)
    .innerJoin(users, eq(users.id, streams.hostId))
    .leftJoin(counts, eq(counts.streamId, streams.id))
    .where(or(eq(streams.hostId, userId), inArray(streams.id, shared)))
    // Upcoming events first (soonest first), then everything else by last change.
    .orderBy(
      sql`${streams.scheduledAt} is null`,
      sql`${streams.scheduledAt} < now()`,
      streams.scheduledAt,
      desc(streams.updatedAt),
    )
    .limit(200);

  return rows.map(({ hostId, ...r }) => ({ ...r, isOwner: hostId === userId }));
}
