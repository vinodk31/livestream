import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { streamInvites, streamSessions, streams, users } from "@/server/db/schema";
import * as auth from "@/server/auth/service";
import { sentEmails } from "@/server/email";
import { __setLiveKitForTesting } from "@/server/livekit";
import { PLANS } from "@/lib/plans";
import { buildIcs } from "@/lib/calendar";
import { invitationFormSchema, streamFormSchema } from "@/lib/validation/stream";
import { createStream, deleteStream, updateInvitation, updateStream } from "@/server/streams/service";
import { listInvitations } from "@/server/invites/overview";
import {
  getOrCreateObsSettings,
  getViewerStream,
  heartbeat,
  inviteCookieValue,
  joinAsViewer,
  resolveViewerAccess,
  startBroadcast,
  unlockWithPasscode,
} from "@/server/streams/broadcast";
import {
  acceptCohostInvite,
  addGuests,
  canSignUp,
  getCohostInvite,
  getOrCreateReferralCode,
  getReferralSummary,
  inviteCohost,
  listCohosts,
  listGuests,
  listSharedStreams,
  notifyGuestsLive,
  openInvite,
  parseGuestList,
  recordSignupReferral,
  removeCohost,
  resendGuestInvite,
  sendAccountInvites,
  setGuestAttendance,
  setGuestRevoked,
} from "@/server/invites/service";
import { RsvpError, submitRsvp, summarizeRsvps } from "@/server/invites/rsvp";
import { setupTestDb } from "../support/db";
import { createFakeLiveKit } from "../support/fake-livekit";

const meta = { ip: "203.0.113.40", userAgent: "vitest" };
const form = (over: Record<string, unknown> = {}) =>
  streamFormSchema.parse({ title: "Family wedding", description: "", privacy: "invite", passcode: "", ...over });
const design = (streamId: string, over: Record<string, unknown> = {}) =>
  updateInvitation(streamId, ownerId, invitationFormSchema.parse({ rsvpEnabled: "on", ...over }), meta);

let t: Awaited<ReturnType<typeof setupTestDb>>;
let lk: ReturnType<typeof createFakeLiveKit>;
let ownerId: string;

async function makeUser(name: string, email: string, verified = true) {
  const { user } = await auth.register({ name, email, password: "correct-horse-1" }, meta);
  if (verified) await t.db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, user.id));
  return user.id;
}

beforeAll(async () => {
  t = await setupTestDb();
});
afterAll(async () => {
  __setLiveKitForTesting(undefined);
  await t.close();
});
beforeEach(async () => {
  await t.reset();
  lk = createFakeLiveKit();
  __setLiveKitForTesting(lk);
  ownerId = await makeUser("Priya Host", "owner@example.com");
  // Most tests exercise paid features; the "plans" block below covers Free.
  await t.db.update(users).set({ plan: "plus" }).where(eq(users.id, ownerId));
  sentEmails.length = 0;
});
afterEach(() => vi.unstubAllEnvs());

const tokenOf = (link: string) => link.split("/i/")[1]!;

describe("guest list", () => {
  it("adds guests with personal links and emails them, with a calendar file when scheduled", async () => {
    const s = await createStream(
      ownerId,
      form({ scheduledAt: "2026-12-20T13:30:00Z", scheduledDurationMin: "120", scheduledTz: "Asia/Kolkata" }),
      meta,
    );
    const { entries } = parseGuestList("Asha <asha@example.com>\nbob@example.com\nGrandma");
    expect(await addGuests(s.id, ownerId, entries, { sendEmails: true }, meta)).toEqual({ added: 3, skipped: 0 });

    const guests = await listGuests(s.id, ownerId);
    expect(guests).toHaveLength(3);
    expect(new Set(guests.map((g) => g.link)).size).toBe(3);
    const asha = guests.find((g) => g.email === "asha@example.com")!;
    expect(asha.link).toMatch(/\/i\/[A-Za-z0-9_-]{24}$/);
    expect(asha.emailedAt).toBeInstanceOf(Date);
    expect(guests.find((g) => g.name === "Grandma")!.emailedAt).toBeNull(); // link only

    expect(sentEmails).toHaveLength(2);
    const mail = sentEmails.find((m) => m.to === "asha@example.com")!;
    expect(mail.subject).toContain("Family wedding");
    expect(mail.text).toContain(asha.link);
    expect(mail.text).toMatch(/December 20, 2026 at 7:00\s?PM \(GMT\+5:30\)/);
    const ics = mail.attachments?.[0];
    expect(ics?.filename).toBe("invite.ics");
    expect(ics?.content).toContain("DTSTART:20261220T133000Z");
    expect(ics?.content).toContain(asha.link); // calendar entry opens their personal link

    // Re-adding the same email is skipped.
    expect(await addGuests(s.id, ownerId, [{ name: null, email: "ASHA@example.com" }], { sendEmails: false }, meta)).toEqual({
      added: 0,
      skipped: 1,
    });
  });

  it("enforces the plan's guest limit and hides the list from strangers", async () => {
    await t.db.update(users).set({ plan: "free" }).where(eq(users.id, ownerId));
    const s = await createStream(ownerId, form(), meta);
    const max = PLANS.free.maxGuestsPerStream;
    const many = Array.from({ length: max + 1 }, (_, i) => ({ name: `G${i}`, email: null }));
    await expect(addGuests(s.id, ownerId, many, { sendEmails: false }, meta)).rejects.toMatchObject({ code: "limit_reached" });
    const stranger = await makeUser("S", "s@example.com");
    await expect(listGuests(s.id, stranger)).rejects.toMatchObject({ code: "not_found" });
    await expect(addGuests(s.id, stranger, [{ name: "x", email: null }], { sendEmails: false }, meta)).rejects.toMatchObject({
      code: "not_found",
    });
  });
});

describe("invite links and access", () => {
  async function invited(privacy: string, over: Record<string, unknown> = {}) {
    const s = await createStream(ownerId, form({ privacy, ...over }), meta);
    await addGuests(s.id, ownerId, [{ name: "Asha", email: "asha@example.com" }], { sendEmails: false }, meta);
    const [g] = await listGuests(s.id, ownerId);
    const opened = (await openInvite(tokenOf(g!.link)))!;
    return { s, guest: g!, opened, cookie: inviteCookieValue(s.id, opened.inviteId) };
  }

  it("opening a link records it and grants access to an invite-only stream", async () => {
    const { s, opened, cookie } = await invited("invite");
    expect(opened).toMatchObject({ slug: s.slug, name: "Asha" });
    await openInvite(tokenOf((await listGuests(s.id, ownerId))[0]!.link));
    const [g] = await listGuests(s.id, ownerId);
    expect(g).toMatchObject({ openCount: 2 });
    expect(g!.firstOpenedAt).toBeInstanceOf(Date);

    const vs = (await getViewerStream(s.slug))!;
    expect((await resolveViewerAccess(vs, {})).ok).toBe(false);
    expect(await resolveViewerAccess(vs, { invite: cookie })).toEqual({
      ok: true,
      canWatch: true,
      inviteId: opened.inviteId,
      attendance: "online",
    });
    // A forged cookie for another invite id, or a tampered signature, fails.
    expect((await resolveViewerAccess(vs, { invite: `${crypto.randomUUID()}.${cookie.split(".")[1]}` })).ok).toBe(false);
    expect((await resolveViewerAccess(vs, { invite: cookie + "x" })).ok).toBe(false);
    // The passcode cookie never opens an invite-only stream.
    expect((await resolveViewerAccess(vs, { pass: "anything" })).ok).toBe(false);
  });

  it("revoking stops the link and the cookie; restoring brings them back", async () => {
    const { s, guest, cookie } = await invited("invite");
    await setGuestRevoked(guest.id, ownerId, true, meta);
    expect(await openInvite(tokenOf(guest.link))).toBeNull();
    const vs = (await getViewerStream(s.slug))!;
    expect((await resolveViewerAccess(vs, { invite: cookie })).ok).toBe(false);
    await setGuestRevoked(guest.id, ownerId, false, meta);
    expect((await resolveViewerAccess(vs, { invite: cookie })).ok).toBe(true);
  });

  it("an invite also opens a passcode-protected stream, and the passcode still works", async () => {
    const { s, cookie } = await invited("private", { passcode: "sesame-1" });
    const vs = (await getViewerStream(s.slug))!;
    expect((await resolveViewerAccess(vs, { invite: cookie })).ok).toBe(true);
    const { cookie: pass } = await unlockWithPasscode(s.slug, "sesame-1");
    expect((await resolveViewerAccess(vs, { pass })).ok).toBe(true);
  });

  it("links to disabled streams stop working", async () => {
    const { s, guest } = await invited("invite");
    await t.db.update(streams).set({ disabledAt: new Date() }).where(eq(streams.id, s.id));
    expect(await openInvite(tokenOf(guest.link))).toBeNull();
    expect(await openInvite("not-a-real-token-123456")).toBeNull();
  });

  it("joining through an invite is attributed to the guest", async () => {
    const { s, cookie } = await invited("invite");
    await startBroadcast(s.id, ownerId, "browser", meta);
    await expect(joinAsViewer(s.slug, {}, "x", meta)).rejects.toMatchObject({ code: "locked" });
    await joinAsViewer(s.slug, { invite: cookie }, "Asha", meta);
    expect((await listGuests(s.id, ownerId))[0]!.watched).toBe(true);
  });
});

describe("rsvp", () => {
  async function withGuests(rsvpEnabled: boolean) {
    const s = await design((await createStream(ownerId, form(), meta)).id, {
      rsvpEnabled: rsvpEnabled ? "on" : undefined,
      inviteTheme: "wedding",
    });
    await addGuests(
      s.id,
      ownerId,
      [
        { name: "Asha", email: null },
        { name: "Bob", email: null },
        { name: "Cy", email: null },
      ],
      { sendEmails: false },
      meta,
    );
    return { s, guests: await listGuests(s.id, ownerId) };
  }

  it("records, changes and summarises replies", async () => {
    const { s, guests } = await withGuests(true);
    expect(s.inviteTheme).toBe("wedding");
    const [a, b, c] = guests.sort((x, y) => x.name!.localeCompare(y.name!));
    expect(await submitRsvp(s.id, a!.id, { response: "yes", partySize: 3, note: "Can't wait" })).toEqual({
      response: "yes",
      partySize: 3,
      note: "Can't wait",
    });
    await submitRsvp(s.id, b!.id, { response: "maybe", partySize: 1, note: null });
    await submitRsvp(s.id, b!.id, { response: "no", partySize: null, note: "Sorry!" }); // changed their mind

    const after = await listGuests(s.id, ownerId);
    const byName = Object.fromEntries(after.map((g) => [g.name, g]));
    expect(byName.Asha).toMatchObject({ rsvp: "yes", rsvpPartySize: 3, rsvpNote: "Can't wait" });
    expect(byName.Asha!.rsvpAt).toBeInstanceOf(Date);
    expect(byName.Bob).toMatchObject({ rsvp: "no", rsvpPartySize: null, rsvpNote: "Sorry!" });
    expect(byName.Cy).toMatchObject({ rsvp: null });
    expect(summarizeRsvps(after)).toEqual({ yes: 1, maybe: 0, no: 1, pending: 1, watchingCount: 3 });

    // Revoked guests can't reply and drop out of the summary.
    await setGuestRevoked(c!.id, ownerId, true, meta);
    await expect(submitRsvp(s.id, c!.id, { response: "yes", partySize: 1, note: null })).rejects.toBeInstanceOf(RsvpError);
    expect(summarizeRsvps(await listGuests(s.id, ownerId)).pending).toBe(0);
  });

  it("is closed when the host turns RSVPs off, and invites can't answer for another stream", async () => {
    const { s, guests } = await withGuests(false);
    await expect(submitRsvp(s.id, guests[0]!.id, { response: "yes", partySize: 1, note: null })).rejects.toMatchObject({
      code: "closed",
    });
    const other = await withGuests(true);
    await expect(submitRsvp(other.s.id, guests[0]!.id, { response: "yes", partySize: 1, note: null })).rejects.toMatchObject({
      code: "not_found",
    });
  });

  it("sends the themed invitation email", async () => {
    const s = await createStream(ownerId, form(), meta);
    await design(s.id, { inviteTheme: "birthday", inviteMessage: "Cake at 5!" });
    await addGuests(s.id, ownerId, [{ name: "Asha", email: "asha@example.com" }], { sendEmails: true }, meta);
    const mail = sentEmails.find((m) => m.to === "asha@example.com")!;
    expect(mail.html).toContain("Cake at 5!");
    expect(mail.html).toContain("RSVP &amp; watch");
  });

  it("saving the event settings keeps the invitation design", async () => {
    const s = await createStream(ownerId, form(), meta);
    await design(s.id, { inviteTheme: "birthday", inviteMessage: "Join us", venue: "Lodhi Garden" });
    const after = await updateStream(s.id, ownerId, form({ title: "Renamed" }), meta);
    expect(after).toMatchObject({ title: "Renamed", inviteTheme: "birthday", inviteMessage: "Join us", venue: "Lodhi Garden", rsvpEnabled: true });
    const stranger = await makeUser("S", "s@example.com");
    await expect(
      updateInvitation(s.id, stranger, invitationFormSchema.parse({ inviteTheme: "classic" }), meta),
    ).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("in-person guests", () => {
  async function hybrid(privacy = "invite") {
    const s = await createStream(
      ownerId,
      form({ privacy, passcode: privacy === "private" ? "sesame-1" : "", scheduledAt: "2026-12-20T13:30:00Z", scheduledTz: "Asia/Kolkata" }),
      meta,
    );
    await design(s.id, { venue: "Taj Palace, New Delhi" });
    await addGuests(s.id, ownerId, [{ name: "Nani", email: "nani@example.com" }], { sendEmails: true, attendance: "in_person" }, meta);
    await addGuests(s.id, ownerId, [{ name: "Ravi", email: "ravi@example.com" }], { sendEmails: true }, meta);
    const guests = await listGuests(s.id, ownerId);
    const nani = guests.find((g) => g.name === "Nani")!;
    const ravi = guests.find((g) => g.name === "Ravi")!;
    const naniCookie = inviteCookieValue(s.id, (await openInvite(tokenOf(nani.link)))!.inviteId);
    return { s, nani, ravi, naniCookie };
  }

  it("get an RSVP invitation with the venue and no live link wording", async () => {
    const { nani, ravi } = await hybrid();
    expect(nani.attendance).toBe("in_person");
    expect(ravi.attendance).toBe("online");
    const toNani = sentEmails.find((m) => m.to === "nani@example.com")!;
    expect(toNani.html).toContain("Taj Palace, New Delhi");
    expect(toNani.html).toContain("would love to see you there in person");
    expect(toNani.html).not.toContain("RSVP &amp; watch");
    expect(toNani.text).toContain("Where: Taj Palace, New Delhi");
    expect(toNani.text).not.toContain("live on HearthLive");
    expect(toNani.attachments?.[0]?.content).toContain("LOCATION:Taj Palace\\, New Delhi");
    const toRavi = sentEmails.find((m) => m.to === "ravi@example.com")!;
    expect(toRavi.html).toContain("RSVP &amp; watch");
    expect(toRavi.html).not.toContain("Taj Palace");
  });

  it("can open their invitation and RSVP, but can't watch a private or invite-only stream", async () => {
    for (const privacy of ["invite", "private"]) {
      const { s, nani, naniCookie } = await hybrid(privacy);
      const vs = (await getViewerStream(s.slug))!;
      expect(await resolveViewerAccess(vs, { invite: naniCookie })).toMatchObject({
        ok: true,
        canWatch: false,
        attendance: "in_person",
      });
      await submitRsvp(s.id, nani.id, { response: "yes", partySize: 2, note: null });
      await startBroadcast(s.id, ownerId, "browser", meta);
      await expect(joinAsViewer(s.slug, { invite: naniCookie }, "Nani", meta)).rejects.toMatchObject({ code: "locked" });
      await t.reset();
      ownerId = await makeUser("Priya Host", "owner@example.com");
      await t.db.update(users).set({ plan: "plus" }).where(eq(users.id, ownerId));
    }
  });

  it("switching a guest to online gives them the stream; we're-live alerts skip in-person guests", async () => {
    const { s, nani, naniCookie } = await hybrid();
    sentEmails.length = 0;
    expect(await notifyGuestsLive(s.id)).toBe(1);
    expect(sentEmails.map((m) => m.to)).toEqual(["ravi@example.com"]);

    await setGuestAttendance(nani.id, ownerId, "online", meta);
    const vs = (await getViewerStream(s.slug))!;
    expect((await resolveViewerAccess(vs, { invite: naniCookie })).canWatch).toBe(true);
    const stranger = await makeUser("S", "s@example.com");
    await expect(setGuestAttendance(nani.id, stranger, "in_person", meta)).rejects.toMatchObject({ code: "not_found" });
  });

  it("the Invitations tab counts guests and replies per event", async () => {
    const { s, nani, ravi } = await hybrid();
    await submitRsvp(s.id, nani.id, { response: "yes", partySize: 3, note: null });
    await submitRsvp(s.id, ravi.id, { response: "maybe", partySize: 1, note: null });
    const empty = await createStream(ownerId, form({ title: "Empty" }), meta);
    const list = await listInvitations(ownerId);
    expect(list.find((i) => i.id === s.id)).toMatchObject({
      venue: "Taj Palace, New Delhi",
      isOwner: true,
      guests: 2,
      inPerson: 1,
      opened: 1,
      yes: 1,
      maybe: 1,
      no: 0,
      people: 3,
    });
    expect(list.find((i) => i.id === empty.id)).toMatchObject({ guests: 0, people: 0 });
    expect(list[0]!.id).toBe(s.id); // scheduled events first
    const stranger = await makeUser("S", "s@example.com");
    expect(await listInvitations(stranger)).toEqual([]);
  });

  it("calendar entries use the venue as the location", () => {
    const ics = buildIcs({
      uid: "x",
      title: "T",
      description: "",
      url: "https://example.com/watch/abc",
      start: new Date("2026-12-20T13:30:00Z"),
      durationMin: 60,
      location: "Taj Palace",
    });
    expect(ics).toContain("LOCATION:Taj Palace");
    expect(ics).toContain("Your invitation: https://example.com/watch/abc");
  });
});

describe("plans", () => {
  it("Free hosts share links but can't email guests; Basic can", async () => {
    await t.db.update(users).set({ plan: "free" }).where(eq(users.id, ownerId));
    const s = await createStream(ownerId, form(), meta);
    await expect(
      addGuests(s.id, ownerId, [{ name: "Asha", email: "asha@example.com" }], { sendEmails: true }, meta),
    ).rejects.toMatchObject({ code: "upgrade_required" });
    // Adding without emails works, and names-only lists ignore the email switch.
    await addGuests(s.id, ownerId, [{ name: "Asha", email: "asha@example.com" }], { sendEmails: false }, meta);
    await addGuests(s.id, ownerId, [{ name: "Grandma", email: null }], { sendEmails: true }, meta);
    const asha = (await listGuests(s.id, ownerId)).find((g) => g.email)!;
    await expect(resendGuestInvite(asha.id, ownerId)).rejects.toMatchObject({ code: "upgrade_required" });
    expect(await notifyGuestsLive(s.id)).toBe(0);
    expect(sentEmails).toHaveLength(0);

    await t.db.update(users).set({ plan: "basic" }).where(eq(users.id, ownerId));
    await resendGuestInvite(asha.id, ownerId);
    expect(sentEmails.map((m) => m.to)).toEqual(["asha@example.com"]);
  });

  it("an expired event pass is treated as Free", async () => {
    await t.db
      .update(users)
      .set({ plan: "basic", planExpiresAt: new Date(Date.now() - 1000) })
      .where(eq(users.id, ownerId));
    const s = await createStream(ownerId, form(), meta);
    await expect(
      addGuests(s.id, ownerId, [{ name: "Asha", email: "asha@example.com" }], { sendEmails: true }, meta),
    ).rejects.toMatchObject({ code: "upgrade_required" });
  });
});

describe("we're live notifications", () => {
  it("emails non-revoked guests with an email, at most once an hour", async () => {
    const s = await createStream(ownerId, form(), meta);
    await addGuests(
      s.id,
      ownerId,
      [
        { name: "A", email: "a@example.com" },
        { name: "B", email: "b@example.com" },
        { name: "Link only", email: null },
      ],
      { sendEmails: false },
      meta,
    );
    const b = (await listGuests(s.id, ownerId)).find((g) => g.email === "b@example.com")!;
    await setGuestRevoked(b.id, ownerId, true, meta);

    expect(await notifyGuestsLive(s.id)).toBe(1);
    expect(sentEmails.map((m) => m.to)).toEqual(["a@example.com"]);
    expect(sentEmails[0]!.subject).toMatch(/^🔴 Live now: Family wedding$/);
    expect(await notifyGuestsLive(s.id)).toBe(0);

    await t.db
      .update(streamInvites)
      .set({ notifiedLiveAt: new Date(Date.now() - 2 * 3_600_000) })
      .where(eq(streamInvites.streamId, s.id));
    expect(await notifyGuestsLive(s.id)).toBe(1);
  });
});

describe("co-hosts", () => {
  it("invite, accept with the matching account, then help run the stream but not own it", async () => {
    const s = await createStream(ownerId, form({ privacy: "unlisted" }), meta);
    const member = await inviteCohost(s.id, ownerId, " Helper@Example.com ", meta);
    expect(sentEmails.at(-1)!.text).toContain(`/join/cohost/${member.token}`);
    await expect(inviteCohost(s.id, ownerId, "helper@example.com", meta)).rejects.toMatchObject({ code: "already_member" });
    await expect(inviteCohost(s.id, ownerId, "owner@example.com", meta)).rejects.toMatchObject({ code: "self" });

    const helperId = await makeUser("Helper", "helper@example.com");
    const wrongId = await makeUser("Wrong", "wrong@example.com");
    await expect(acceptCohostInvite(member.token, { id: wrongId, email: "wrong@example.com" }, meta)).rejects.toMatchObject({
      code: "wrong_account",
    });
    // Before accepting: no access.
    await expect(startBroadcast(s.id, helperId, "browser", meta)).rejects.toMatchObject({ code: "not_found" });

    expect(await acceptCohostInvite(member.token, { id: helperId, email: "HELPER@example.com" }, meta)).toBe(s.id);
    expect((await getCohostInvite(member.token))?.accepted).toBe(true);
    expect((await listCohosts(s.id, ownerId))[0]).toMatchObject({ name: "Helper", email: "helper@example.com" });
    expect((await listSharedStreams(helperId)).map((x) => x.title)).toEqual(["Family wedding"]);

    // Can: go live (own LiveKit identity), heartbeat, OBS, guest list.
    const conn = await startBroadcast(s.id, helperId, "browser", meta);
    expect(lk.tokens.at(-1)!.identity).toMatch(/^host_/);
    expect(lk.tokens.at(-1)!.name).toBe("Helper");
    await startBroadcast(s.id, ownerId, "browser", meta);
    expect(lk.tokens.at(-1)!.identity).not.toBe(lk.tokens.at(-2)!.identity);
    expect((await heartbeat(s.id, helperId, meta)).live).toBe(true);
    await getOrCreateObsSettings(s.id, helperId);
    await addGuests(s.id, helperId, [{ name: "Via co-host", email: null }], { sendEmails: false }, meta);
    expect(conn.sessionId).toBeTruthy();

    // Can't: edit, delete, manage co-hosts.
    await expect(updateStream(s.id, helperId, form({ title: "Hijacked" }), meta)).rejects.toMatchObject({ code: "not_found" });
    await expect(deleteStream(s.id, helperId, meta)).rejects.toMatchObject({ code: "not_found" });
    await expect(inviteCohost(s.id, helperId, "x@example.com", meta)).rejects.toMatchObject({ code: "not_found" });
    await expect(listCohosts(s.id, helperId)).rejects.toMatchObject({ code: "not_found" });
  });

  it("uses the owner's plan limits and verification of whoever goes live", async () => {
    await t.db.update(users).set({ plan: "free" }).where(eq(users.id, ownerId));
    const s = await createStream(ownerId, form({ privacy: "unlisted" }), meta);
    const m = await inviteCohost(s.id, ownerId, "helper@example.com", meta);
    const helperId = await makeUser("Helper", "helper@example.com", false);
    await acceptCohostInvite(m.token, { id: helperId, email: "helper@example.com" }, meta);
    await expect(startBroadcast(s.id, helperId, "browser", meta)).rejects.toMatchObject({ code: "email_unverified" });
    await t.db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, helperId));

    const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1, 0, 0, 1));
    await t.db.insert(streamSessions).values({
      streamId: s.id,
      livekitRoom: "old",
      startedAt: monthStart,
      endedAt: new Date(monthStart.getTime() + PLANS.free.monthlyStreamHours * 3_600_000),
    });
    await expect(startBroadcast(s.id, helperId, "browser", meta)).rejects.toMatchObject({ code: "quota_exceeded" });
  });

  it("owner removes, or the co-host leaves; access ends", async () => {
    const s = await createStream(ownerId, form({ privacy: "unlisted" }), meta);
    const m = await inviteCohost(s.id, ownerId, "helper@example.com", meta);
    const helperId = await makeUser("Helper", "helper@example.com");
    await acceptCohostInvite(m.token, { id: helperId, email: "helper@example.com" }, meta);
    const stranger = await makeUser("S", "s@example.com");
    await expect(removeCohost(m.id, stranger, meta)).rejects.toMatchObject({ code: "not_found" });
    await removeCohost(m.id, helperId, meta); // leave
    await expect(heartbeat(s.id, helperId, meta)).rejects.toMatchObject({ code: "not_found" });
    expect(await listSharedStreams(helperId)).toEqual([]);
  });

  it("caps co-hosts per stream by plan", async () => {
    await t.db.update(users).set({ plan: "free" }).where(eq(users.id, ownerId));
    const s = await createStream(ownerId, form({ privacy: "unlisted" }), meta);
    for (let i = 0; i < PLANS.free.maxCohostsPerStream; i++) await inviteCohost(s.id, ownerId, `h${i}@example.com`, meta);
    await expect(inviteCohost(s.id, ownerId, "one-more@example.com", meta)).rejects.toMatchObject({ code: "limit_reached" });
  });
});

describe("join HearthLive", () => {
  it("gives each user a stable referral link and credits sign-ups", async () => {
    const code = await getOrCreateReferralCode(ownerId);
    expect(code).toMatch(/^[a-z0-9]{8}$/);
    expect(await getOrCreateReferralCode(ownerId)).toBe(code);

    const newId = await makeUser("Newbie", "newbie@example.com");
    await recordSignupReferral(newId, "newbie@example.com", code);
    const summary = await getReferralSummary(ownerId);
    expect(summary.link).toMatch(new RegExp(`/register\\?ref=${code}$`));
    expect(summary.joined.map((j) => j.name)).toEqual(["Newbie"]);
  });

  it("emails invitations, skips existing members, and credits the inviter on sign-up", async () => {
    await makeUser("Existing", "existing@example.com");
    const res = await sendAccountInvites(
      ownerId,
      ["friend@example.com", "existing@example.com", "bad", "FRIEND@example.com"],
      meta,
    );
    expect(res).toMatchObject({ sent: 1, failed: [], alreadyMembers: ["existing@example.com"] });
    expect(sentEmails.at(-1)!.text).toMatch(/\/register\?ref=[a-z0-9]{8}/);
    expect((await getReferralSummary(ownerId)).pending.map((p) => p.email)).toEqual(["friend@example.com"]);

    const friendId = await makeUser("Friend", "friend@example.com");
    await recordSignupReferral(friendId, "friend@example.com", null);
    const [friend] = await t.db.select().from(users).where(eq(users.id, friendId));
    expect(friend!.invitedById).toBe(ownerId);
    expect((await getReferralSummary(ownerId)).pending).toEqual([]);
  });

  it("invite-only sign-up allows referral links and invited addresses only", async () => {
    vi.stubEnv("SIGNUP_INVITE_ONLY", "true");
    const code = await getOrCreateReferralCode(ownerId);
    expect(await canSignUp("random@example.com", null)).toBe(false);
    expect(await canSignUp("random@example.com", "nope1234")).toBe(false);
    expect(await canSignUp("random@example.com", code)).toBe(true);
    await sendAccountInvites(ownerId, ["invited@example.com"], meta);
    expect(await canSignUp("Invited@Example.com", null)).toBe(true);
    const s = await createStream(ownerId, form(), meta);
    await inviteCohost(s.id, ownerId, "cohost@example.com", meta);
    expect(await canSignUp("cohost@example.com", null)).toBe(true);
    vi.stubEnv("SIGNUP_INVITE_ONLY", "");
    expect(await canSignUp("random@example.com", null)).toBe(true);
  });
});
