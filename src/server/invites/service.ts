import "server-only";
import { randomInt } from "node:crypto";
import { and, desc, eq, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { z } from "zod";
import { planFor } from "@/lib/plans";
import { buildIcs, formatWhen, googleCalendarUrl } from "@/lib/calendar";
import { getDb } from "../db";
import { accountInvites, streamInvites, streamMembers, streams, users, type Stream } from "../db/schema";
import { audit } from "../audit";
import { generateToken } from "../auth/tokens";
import { env } from "../env";
import { sendEmail, sendEmailBatch } from "../email";
import {
  accountInviteMessage,
  cohostInviteMessage,
  guestInviteMessage,
  liveNowMessage,
} from "../email/templates";
import type { RequestMeta } from "../request";
import { getStreamAccess } from "../streams/access";
import { getStreamForHost, StreamError } from "../streams/service";
import { watchUrl } from "../streams/share";

export class InviteError extends Error {
  constructor(
    public code:
      | "not_found"
      | "limit_reached"
      | "self"
      | "wrong_account"
      | "already_member"
      | "invite_only_signup"
      | "no_valid_entries"
      /** The owner's plan doesn't include this (e.g. email invites on Free). */
      | "upgrade_required",
  ) {
    super(code);
  }
}

const emailSchema = z.email();
const clean = (s: string) => s.replace(/\s+/g, " ").trim();

// ---------- Guest list ----------

export type GuestEntry = { name: string | null; email: string | null };
export type Attendance = "online" | "in_person";
export const ATTENDANCE = ["online", "in_person"] as const satisfies readonly Attendance[];

/**
 * Parses one guest per line. Accepts "Name <email>", "Name, email", "email", or just "Name"
 * (a link-only guest, for sharing over WhatsApp/SMS). Invalid emails are reported, not guessed.
 */
export function parseGuestList(text: string): { entries: GuestEntry[]; invalid: string[] } {
  const entries: GuestEntry[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n|;/)) {
    const line = clean(raw);
    if (!line) continue;
    let name: string | null = null;
    let email: string | null = null;
    const angle = line.match(/^(.*?)<\s*([^>]+)\s*>$/);
    if (angle) {
      name = clean(clean(angle[1]!).replace(/^["']|["']$/g, "")) || null;
      email = angle[2]!.trim();
    } else if (line.includes("@")) {
      const parts = line.split(/[,\t]/).map(clean).filter(Boolean);
      email = parts.find((p) => p.includes("@")) ?? null;
      name = parts.filter((p) => p !== email).join(" ") || null;
    } else {
      name = line;
    }
    if (email) {
      email = email.toLowerCase();
      if (!emailSchema.safeParse(email).success) {
        invalid.push(line);
        continue;
      }
      if (seen.has(email)) continue;
      seen.add(email);
    }
    entries.push({ name: name?.slice(0, 100) ?? null, email });
  }
  return { entries, invalid };
}

export function inviteLink(token: string): string {
  return `${env.appUrl}/i/${token}`;
}

function scheduleDetails(stream: Stream, attendance: Attendance = "online") {
  if (!stream.scheduledAt) return { when: null, google: null, ics: null };
  const event = {
    title: stream.title,
    description: stream.description ?? "",
    url: watchUrl(stream.slug),
    start: stream.scheduledAt,
    durationMin: stream.scheduledDurationMin ?? 60,
    location: attendance === "in_person" ? stream.venue : null,
  };
  return {
    when: formatWhen(stream.scheduledAt, stream.scheduledTz),
    google: googleCalendarUrl(event),
    ics: buildIcs({ ...event, uid: stream.id }),
  };
}

async function ownerOf(stream: Stream) {
  const [owner] = await getDb().select().from(users).where(eq(users.id, stream.hostId)).limit(1);
  if (!owner) throw new InviteError("not_found");
  return owner;
}

async function emailGuest(
  stream: Stream,
  hostName: string,
  invite: { id: string; token: string; name: string | null; email: string | null; attendance: Attendance },
) {
  if (!invite.email) return;
  const sched = scheduleDetails(stream, invite.attendance);
  // Personal link: the calendar entry carries it too, so the guest never needs a passcode.
  const link = inviteLink(invite.token);
  try {
    await sendEmail(
      guestInviteMessage({
        to: invite.email,
        guestName: invite.name,
        hostName,
        title: stream.title,
        link,
        when: sched.when,
        googleCalendarUrl: sched.google,
        ics: sched.ics?.replace(watchUrl(stream.slug), link) ?? null,
        theme: stream.inviteTheme,
        message: stream.inviteMessage,
        rsvp: stream.rsvpEnabled,
        inPerson: invite.attendance === "in_person",
        venue: stream.venue,
      }),
    );
    await getDb()
      .update(streamInvites)
      .set({ emailedAt: new Date(), emailError: null })
      .where(eq(streamInvites.id, invite.id));
  } catch (err) {
    console.error("[invites] email failed", err);
    await getDb()
      .update(streamInvites)
      .set({ emailError: "Email couldn't be sent. Copy the link and send it yourself." })
      .where(eq(streamInvites.id, invite.id));
  }
}

/** Owner or co-host adds guests. Duplicate emails are skipped. Optionally emails each new guest. */
export async function addGuests(
  streamId: string,
  actorId: string,
  entries: GuestEntry[],
  opts: { sendEmails: boolean; attendance?: Attendance },
  meta: RequestMeta,
): Promise<{ added: number; skipped: number }> {
  const attendance = opts.attendance ?? "online";
  if (entries.length === 0) throw new InviteError("no_valid_entries");
  const { stream } = await getStreamAccess(streamId, actorId).catch(() => {
    throw new InviteError("not_found");
  });
  const owner = await ownerOf(stream);
  const db = getDb();
  const [{ n } = { n: 0 }] = await db
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(streamInvites)
    .where(eq(streamInvites.streamId, stream.id));
  if (n + entries.length > planFor(owner).maxGuestsPerStream) throw new InviteError("limit_reached");
  if (opts.sendEmails && entries.some((e) => e.email) && !planFor(owner).emailInvites) throw new InviteError("upgrade_required");

  const inserted = await db
    .insert(streamInvites)
    .values(entries.map((e) => ({ streamId: stream.id, token: generateToken(18), name: e.name, email: e.email, attendance })))
    .onConflictDoNothing()
    .returning();
  if (opts.sendEmails) {
    for (const inv of inserted) await emailGuest(stream, owner.name, inv);
  }
  await audit({
    action: "invite.guests_added",
    actorId,
    targetType: "stream",
    targetId: stream.id,
    metadata: { added: inserted.length, emailed: opts.sendEmails, attendance },
    ip: meta.ip,
  });
  return { added: inserted.length, skipped: entries.length - inserted.length };
}

export type GuestRow = {
  id: string;
  name: string | null;
  email: string | null;
  link: string;
  emailedAt: Date | null;
  emailError: string | null;
  firstOpenedAt: Date | null;
  lastOpenedAt: Date | null;
  openCount: number;
  revokedAt: Date | null;
  watched: boolean;
  rsvp: "yes" | "maybe" | "no" | null;
  rsvpPartySize: number | null;
  rsvpNote: string | null;
  rsvpAt: Date | null;
  attendance: Attendance;
  createdAt: Date;
};

export async function listGuests(streamId: string, actorId: string): Promise<GuestRow[]> {
  await getStreamAccess(streamId, actorId).catch(() => {
    throw new InviteError("not_found");
  });
  const rows = await getDb()
    .select({
      invite: streamInvites,
      // Fully qualified: inside a correlated subquery an unqualified "id" would bind to viewer_stats.
      watched: sql<boolean>`exists (select 1 from "viewer_stats" vs where vs."invite_id" = "stream_invites"."id")`,
    })
    .from(streamInvites)
    .where(eq(streamInvites.streamId, streamId))
    .orderBy(desc(streamInvites.createdAt));
  return rows.map(({ invite: i, watched }) => ({
    id: i.id,
    name: i.name,
    email: i.email,
    link: inviteLink(i.token),
    emailedAt: i.emailedAt,
    emailError: i.emailError,
    firstOpenedAt: i.firstOpenedAt,
    lastOpenedAt: i.lastOpenedAt,
    openCount: i.openCount,
    revokedAt: i.revokedAt,
    watched: !!watched,
    rsvp: i.rsvp,
    rsvpPartySize: i.rsvpPartySize,
    rsvpNote: i.rsvpNote,
    rsvpAt: i.rsvpAt,
    attendance: i.attendance,
    createdAt: i.createdAt,
  }));
}

async function guestFor(inviteId: string, actorId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(inviteId)) throw new InviteError("not_found");
  const [inv] = await getDb().select().from(streamInvites).where(eq(streamInvites.id, inviteId)).limit(1);
  if (!inv) throw new InviteError("not_found");
  const { stream } = await getStreamAccess(inv.streamId, actorId).catch(() => {
    throw new InviteError("not_found");
  });
  return { inv, stream };
}

export async function resendGuestInvite(inviteId: string, actorId: string): Promise<void> {
  const { inv, stream } = await guestFor(inviteId, actorId);
  if (inv.revokedAt || !inv.email) return;
  const owner = await ownerOf(stream);
  if (!planFor(owner).emailInvites) throw new InviteError("upgrade_required");
  await emailGuest(stream, owner.name, inv);
}

/** Revoked links stop working on the next page load or join. */
export async function setGuestRevoked(inviteId: string, actorId: string, revoked: boolean, meta: RequestMeta) {
  const { inv } = await guestFor(inviteId, actorId);
  await getDb().update(streamInvites).set({ revokedAt: revoked ? new Date() : null }).where(eq(streamInvites.id, inv.id));
  await audit({
    action: revoked ? "invite.guest_revoked" : "invite.guest_restored",
    actorId,
    targetType: "stream",
    targetId: inv.streamId,
    ip: meta.ip,
  });
}

/** Switches a guest between watching online and attending in person. Their link stays the same. */
export async function setGuestAttendance(inviteId: string, actorId: string, attendance: Attendance, meta: RequestMeta) {
  if (!ATTENDANCE.includes(attendance)) throw new InviteError("not_found");
  const { inv } = await guestFor(inviteId, actorId);
  if (inv.attendance === attendance) return;
  await getDb().update(streamInvites).set({ attendance }).where(eq(streamInvites.id, inv.id));
  await audit({
    action: "invite.guest_attendance",
    actorId,
    targetType: "stream",
    targetId: inv.streamId,
    metadata: { attendance },
    ip: meta.ip,
  });
}

export async function removeGuest(inviteId: string, actorId: string): Promise<void> {
  const { inv } = await guestFor(inviteId, actorId);
  await getDb().delete(streamInvites).where(eq(streamInvites.id, inv.id));
}

/** Called when someone opens /i/{token}. Records the open and says where to send them. */
export async function openInvite(token: string): Promise<{ streamId: string; slug: string; inviteId: string; name: string | null } | null> {
  if (!/^[A-Za-z0-9_-]{16,48}$/.test(token)) return null;
  const [row] = await getDb()
    .select({ inv: streamInvites, slug: streams.slug, disabled: streams.disabledAt, hostDisabled: users.disabledAt })
    .from(streamInvites)
    .innerJoin(streams, eq(streams.id, streamInvites.streamId))
    .innerJoin(users, eq(users.id, streams.hostId))
    .where(eq(streamInvites.token, token))
    .limit(1);
  if (!row || row.inv.revokedAt || row.disabled || row.hostDisabled) return null;
  await getDb()
    .update(streamInvites)
    .set({
      firstOpenedAt: sql`coalesce(${streamInvites.firstOpenedAt}, now())`,
      lastOpenedAt: new Date(),
      openCount: sql`${streamInvites.openCount} + 1`,
    })
    .where(eq(streamInvites.id, row.inv.id));
  return { streamId: row.inv.streamId, slug: row.slug, inviteId: row.inv.id, name: row.inv.name };
}

/** "We're live" email to guests, at most once an hour per guest. Never throws. */
export async function notifyGuestsLive(streamId: string): Promise<number> {
  try {
    const db = getDb();
    const [stream] = await db.select().from(streams).where(eq(streams.id, streamId)).limit(1);
    if (!stream) return 0;
    const owner = await ownerOf(stream);
    if (!planFor(owner).emailInvites) return 0; // Free: guests use their link / WhatsApp
    const due = await db
      .select()
      .from(streamInvites)
      .where(
        and(
          eq(streamInvites.streamId, streamId),
          isNotNull(streamInvites.email),
          isNull(streamInvites.revokedAt),
          // In-person guests are at the venue; the live link isn't theirs.
          eq(streamInvites.attendance, "online"),
          or(isNull(streamInvites.notifiedLiveAt), lt(streamInvites.notifiedLiveAt, new Date(Date.now() - 3_600_000))),
        ),
      );
    if (due.length === 0) return 0;
    const { failed } = await sendEmailBatch(
      due.map((i) => liveNowMessage({ to: i.email!, hostName: owner.name, title: stream.title, link: inviteLink(i.token) })),
    );
    const sent = due.filter((i) => !failed.includes(i.email!)).map((i) => i.id);
    if (sent.length) await db.update(streamInvites).set({ notifiedLiveAt: new Date() }).where(inArray(streamInvites.id, sent));
    return sent.length;
  } catch (err) {
    console.error("[invites] live notification failed", err);
    return 0;
  }
}

// ---------- Co-hosts ----------

export function cohostLink(token: string): string {
  return `${env.appUrl}/join/cohost/${token}`;
}

/** Owner invites someone by email to help run the stream. */
export async function inviteCohost(streamId: string, ownerId: string, rawEmail: string, meta: RequestMeta) {
  const email = rawEmail.trim().toLowerCase();
  if (!emailSchema.safeParse(email).success) throw new InviteError("no_valid_entries");
  const stream = await getStreamForHost(streamId, ownerId).catch((err) => {
    if (err instanceof StreamError) throw new InviteError("not_found");
    throw err;
  });
  const owner = await ownerOf(stream);
  if (owner.email.toLowerCase() === email) throw new InviteError("self");
  const db = getDb();
  const existing = await db.select({ id: streamMembers.id }).from(streamMembers).where(eq(streamMembers.streamId, stream.id));
  if (existing.length >= planFor(owner).maxCohostsPerStream) throw new InviteError("limit_reached");
  const [member] = await db
    .insert(streamMembers)
    .values({ streamId: stream.id, email, token: generateToken(18), invitedById: ownerId })
    .onConflictDoNothing()
    .returning();
  if (!member) throw new InviteError("already_member");
  try {
    await sendEmail(cohostInviteMessage({ to: email, inviterName: owner.name, title: stream.title, link: cohostLink(member.token) }));
  } catch (err) {
    console.error("[cohost] email failed", err);
    await db
      .update(streamMembers)
      .set({ emailError: "Email couldn't be sent. Copy the invite link and send it yourself." })
      .where(eq(streamMembers.id, member.id));
  }
  await audit({ action: "invite.cohost_invited", actorId: ownerId, targetType: "stream", targetId: stream.id, metadata: { email }, ip: meta.ip });
  return member;
}

export async function listCohosts(streamId: string, ownerId: string) {
  await getStreamForHost(streamId, ownerId).catch(() => {
    throw new InviteError("not_found");
  });
  const rows = await getDb()
    .select({ m: streamMembers, name: users.name })
    .from(streamMembers)
    .leftJoin(users, eq(users.id, streamMembers.userId))
    .where(eq(streamMembers.streamId, streamId))
    .orderBy(desc(streamMembers.createdAt));
  return rows.map(({ m, name }) => ({
    id: m.id,
    email: m.email,
    name,
    acceptedAt: m.acceptedAt,
    emailError: m.emailError,
    link: cohostLink(m.token),
  }));
}

/** Owner removes a co-host, or a co-host leaves. */
export async function removeCohost(memberId: string, actorId: string, meta: RequestMeta) {
  if (!/^[0-9a-f-]{36}$/i.test(memberId)) throw new InviteError("not_found");
  const [row] = await getDb()
    .select({ m: streamMembers, hostId: streams.hostId })
    .from(streamMembers)
    .innerJoin(streams, eq(streams.id, streamMembers.streamId))
    .where(eq(streamMembers.id, memberId))
    .limit(1);
  if (!row || (row.hostId !== actorId && row.m.userId !== actorId)) throw new InviteError("not_found");
  await getDb().delete(streamMembers).where(eq(streamMembers.id, memberId));
  await audit({ action: "invite.cohost_removed", actorId, targetType: "stream", targetId: row.m.streamId, ip: meta.ip });
}

export async function getCohostInvite(token: string) {
  if (!/^[A-Za-z0-9_-]{16,48}$/.test(token)) return null;
  const [row] = await getDb()
    .select({ m: streamMembers, title: streams.title, ownerName: users.name })
    .from(streamMembers)
    .innerJoin(streams, eq(streams.id, streamMembers.streamId))
    .innerJoin(users, eq(users.id, streams.hostId))
    .where(eq(streamMembers.token, token))
    .limit(1);
  return row ? { email: row.m.email, accepted: row.m.acceptedAt != null, streamId: row.m.streamId, title: row.title, ownerName: row.ownerName } : null;
}

/** The signed-in user accepts. Their account email must match the invited address. */
export async function acceptCohostInvite(token: string, user: { id: string; email: string }, meta: RequestMeta): Promise<string> {
  const invite = await getCohostInvite(token);
  if (!invite) throw new InviteError("not_found");
  if (invite.email.toLowerCase() !== user.email.toLowerCase()) throw new InviteError("wrong_account");
  await getDb()
    .update(streamMembers)
    .set({ userId: user.id, acceptedAt: sql`coalesce(${streamMembers.acceptedAt}, now())` })
    .where(eq(streamMembers.token, token));
  await audit({ action: "invite.cohost_accepted", actorId: user.id, targetType: "stream", targetId: invite.streamId, ip: meta.ip });
  return invite.streamId;
}

/** Streams the user co-hosts (accepted), for "Shared with you". */
export async function listSharedStreams(userId: string) {
  return getDb()
    .select({
      id: streams.id,
      title: streams.title,
      status: streams.status,
      privacy: streams.privacy,
      ownerName: users.name,
      scheduledAt: streams.scheduledAt,
    })
    .from(streamMembers)
    .innerJoin(streams, eq(streams.id, streamMembers.streamId))
    .innerJoin(users, eq(users.id, streams.hostId))
    .where(and(eq(streamMembers.userId, userId), isNotNull(streamMembers.acceptedAt)))
    .orderBy(desc(streams.updatedAt));
}

// ---------- Join HearthLive (referrals) ----------

const CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

export async function getOrCreateReferralCode(userId: string): Promise<string> {
  const db = getDb();
  const [u] = await db.select({ code: users.referralCode }).from(users).where(eq(users.id, userId)).limit(1);
  if (u?.code) return u.code;
  for (let attempt = 0; attempt < 5; attempt++) {
    let code = "";
    for (let i = 0; i < 8; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
    try {
      const [row] = await db
        .update(users)
        .set({ referralCode: code })
        .where(and(eq(users.id, userId), isNull(users.referralCode)))
        .returning({ code: users.referralCode });
      if (row?.code) return row.code;
      const [again] = await db.select({ code: users.referralCode }).from(users).where(eq(users.id, userId)).limit(1);
      if (again?.code) return again.code;
    } catch (err) {
      if ((err as { code?: string }).code !== "23505") throw err;
    }
  }
  throw new Error("Couldn't create a referral code");
}

export const referralLink = (code: string) => `${env.appUrl}/register?ref=${code}`;

export async function findReferrer(code: string | null | undefined) {
  if (!code || !/^[a-z0-9]{6,16}$/.test(code)) return null;
  const [u] = await getDb()
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(and(eq(users.referralCode, code), isNull(users.disabledAt)))
    .limit(1);
  return u ?? null;
}

export function signupIsInviteOnly(): boolean {
  return process.env.SIGNUP_INVITE_ONLY === "true";
}

/**
 * Whether this email may sign up when sign-up is invite-only: a valid referral link,
 * or an outstanding account or co-host invitation to this address.
 */
export async function canSignUp(email: string, refCode: string | null): Promise<boolean> {
  if (!signupIsInviteOnly()) return true;
  if (await findReferrer(refCode)) return true;
  const e = email.toLowerCase();
  const [acct] = await getDb().select({ id: accountInvites.id }).from(accountInvites).where(sql`lower(${accountInvites.email}) = ${e}`).limit(1);
  if (acct) return true;
  const [member] = await getDb().select({ id: streamMembers.id }).from(streamMembers).where(sql`lower(${streamMembers.email}) = ${e}`).limit(1);
  return !!member;
}

/** After sign-up: remember who referred the user and mark matching invitations accepted. */
export async function recordSignupReferral(userId: string, email: string, refCode: string | null) {
  const referrer = await findReferrer(refCode);
  const db = getDb();
  if (referrer && referrer.id !== userId) {
    await db.update(users).set({ invitedById: referrer.id }).where(and(eq(users.id, userId), isNull(users.invitedById)));
  }
  await db
    .update(accountInvites)
    .set({ acceptedUserId: userId })
    .where(and(sql`lower(${accountInvites.email}) = ${email.toLowerCase()}`, isNull(accountInvites.acceptedUserId)));
  if (!referrer) {
    // Invited by email without the link: credit the earliest inviter.
    const [first] = await db
      .select({ inviterId: accountInvites.inviterId })
      .from(accountInvites)
      .where(sql`lower(${accountInvites.email}) = ${email.toLowerCase()}`)
      .orderBy(accountInvites.createdAt)
      .limit(1);
    if (first) await db.update(users).set({ invitedById: first.inviterId }).where(and(eq(users.id, userId), isNull(users.invitedById)));
  }
}

/** Emails "join HearthLive" invitations with the inviter's referral link. */
export async function sendAccountInvites(inviterId: string, emails: string[], meta: RequestMeta) {
  const db = getDb();
  const [inviter] = await db.select().from(users).where(eq(users.id, inviterId)).limit(1);
  if (!inviter) throw new InviteError("not_found");
  const clean = [...new Set(emails.map((e) => e.trim().toLowerCase()))].filter((e) => emailSchema.safeParse(e).success);
  if (clean.length === 0) throw new InviteError("no_valid_entries");
  const link = referralLink(await getOrCreateReferralCode(inviterId));
  const existingUsers = new Set(
    (await db.select({ email: users.email }).from(users).where(inArray(sql`lower(${users.email})`, clean))).map((u) =>
      u.email.toLowerCase(),
    ),
  );
  let sent = 0;
  const failed: string[] = [];
  for (const email of clean) {
    if (existingUsers.has(email)) continue;
    const [row] = await db.insert(accountInvites).values({ inviterId, email }).onConflictDoNothing().returning();
    if (!row) continue;
    try {
      await sendEmail(accountInviteMessage({ to: email, inviterName: inviter.name, link }));
      sent++;
    } catch {
      failed.push(email);
      await db.update(accountInvites).set({ emailError: "Email couldn't be sent." }).where(eq(accountInvites.id, row.id));
    }
  }
  await audit({ action: "invite.account_invites_sent", actorId: inviterId, metadata: { sent, failed: failed.length }, ip: meta.ip });
  return { sent, failed, alreadyMembers: clean.filter((e) => existingUsers.has(e)) };
}

export async function getReferralSummary(userId: string) {
  const db = getDb();
  const [code, invites, joined] = await Promise.all([
    getOrCreateReferralCode(userId),
    db.select().from(accountInvites).where(eq(accountInvites.inviterId, userId)).orderBy(desc(accountInvites.createdAt)).limit(50),
    db
      .select({ id: users.id, name: users.name, createdAt: users.createdAt })
      .from(users)
      .where(eq(users.invitedById, userId))
      .orderBy(desc(users.createdAt))
      .limit(50),
  ]);
  return {
    link: referralLink(code),
    pending: invites.filter((i) => !i.acceptedUserId).map((i) => ({ email: i.email, createdAt: i.createdAt, emailError: i.emailError })),
    joined,
  };
}
