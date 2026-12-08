import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Logo, LogoMark } from "@/components/logo";
import { InviteOnlyGate, PasscodeGate } from "@/components/live/passcode-gate";
import { formatWhen, googleCalendarUrl } from "@/lib/calendar";
import { InvitationStage } from "@/components/invitation/invitation-stage";
import { getDb } from "@/server/db";
import { streamInvites } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { watchUrl } from "@/server/streams/share";
import { ReportButton } from "@/components/live/report-button";
import { PlayerLoader } from "@/components/live/loaders";
import { accessCookieName, getViewerStream, inviteCookieName, resolveViewerAccess } from "@/server/streams/broadcast";
import { getPublicStream } from "@/server/streams/public";
import { getLatestReplay } from "@/server/streams/recording-service";

export async function generateMetadata({ params }: PageProps<"/watch/[slug]">): Promise<Metadata> {
  const stream = await getPublicStream((await params).slug);
  if (!stream) return { title: "Stream not found", robots: { index: false } };
  const isPrivate = stream.privacy === "private" || stream.privacy === "invite";
  const title = isPrivate ? "Private stream" : stream.title;
  const description = isPrivate
    ? "You've been invited to a private live stream on HearthLive."
    : (stream.description ?? `A live stream by ${stream.hostName}`);
  return {
    title,
    description,
    robots: { index: stream.privacy === "public", follow: false },
    referrer: "no-referrer",
    alternates: { canonical: `/watch/${stream.slug}` },
    // Link previews (WhatsApp, iMessage, Slack...). Private streams don't reveal their title or thumbnail.
    openGraph: {
      type: "video.other",
      title,
      description,
      url: `/watch/${stream.slug}`,
      ...(!isPrivate && stream.thumbnailUrl ? { images: [{ url: stream.thumbnailUrl }] } : {}),
    },
  };
}

export default async function WatchPage({ params }: PageProps<"/watch/[slug]">) {
  const { slug } = await params;
  const [stream, access] = await Promise.all([getPublicStream(slug), getViewerStream(slug)]);
  if (!stream || !access) notFound();
  const jar = await cookies();
  const {
    ok: unlocked,
    canWatch,
    inviteId,
    attendance,
  } = await resolveViewerAccess(access, {
    pass: jar.get(accessCookieName(access.id))?.value,
    invite: jar.get(inviteCookieName(access.id))?.value,
  });
  // In-person guests get the invitation (venue + RSVP) and never the player.
  const inPerson = attendance === "in_person";
  const replay = canWatch && !inPerson && stream.status === "ended" ? await getLatestReplay(stream.id).catch(() => null) : null;
  const guest = inviteId
    ? ((
        await getDb()
          .select({ name: streamInvites.name, rsvp: streamInvites.rsvp, partySize: streamInvites.rsvpPartySize, note: streamInvites.rsvpNote })
          .from(streamInvites)
          .where(eq(streamInvites.id, inviteId))
      )[0] ?? null)
    : null;
  const guestName = guest?.name ?? null;
  const schedule =
    unlocked && stream.scheduledAt
      ? {
          startsAt: stream.scheduledAt.toISOString(),
          icsUrl: `/api/public/watch/${slug}/calendar`,
          googleUrl: googleCalendarUrl({
            title: stream.title,
            description: stream.description ?? "",
            url: watchUrl(slug),
            start: stream.scheduledAt,
            durationMin: stream.scheduledDurationMin ?? 60,
            location: inPerson ? stream.venue : null,
          }),
        }
      : null;

  // Before the stream starts, the page is the invitation (and RSVP for guests with a personal link).
  // For in-person guests it stays the invitation.
  const invitation =
    unlocked && (inPerson || stream.status === "idle") ? (
      <InvitationStage
        card={{
          theme: stream.inviteTheme,
          title: stream.title,
          hostName: stream.hostName,
          when: stream.scheduledAt ? formatWhen(stream.scheduledAt, stream.scheduledTz) : null,
          message: stream.inviteMessage,
          guestName,
          coverUrl: stream.thumbnailUrl,
          inPerson,
          venue: stream.venue,
        }}
        schedule={schedule}
        rsvp={
          guest && stream.rsvpEnabled
            ? {
                slug,
                initial: guest.rsvp ? { response: guest.rsvp, partySize: guest.partySize, note: guest.note } : null,
              }
            : null
        }
      />
    ) : null;

  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-hidden bg-neutral-950 text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="il-aurora -top-40 left-[10%] size-[520px] bg-live/25" />
        <div className="il-aurora top-[30%] -right-40 size-[460px] bg-amber-500/15 [animation-delay:-8s]" />
        <div className="il-grid absolute inset-0 opacity-60" />
      </div>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-4">
        <Logo className="text-white" />
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-2 pb-12">
        {unlocked && inPerson ? (
          invitation
        ) : unlocked && canWatch ? (
          <>
            <PlayerLoader
              slug={slug}
              initialStatus={stream.status}
              title={stream.title}
              hostName={stream.hostName}
              thumbnailUrl={stream.thumbnailUrl}
              chatEnabled={stream.chatEnabled}
              replay={
                replay
                  ? {
                      url: replay.url,
                      recordedAt: replay.recordedAt.toISOString(),
                    }
                  : null
              }
              guestName={guestName}
              schedule={schedule}
              invitation={invitation}
            />
            {stream.description && (
              <p className="mt-4 max-w-3xl rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm leading-relaxed whitespace-pre-line text-white/80">
                {stream.description}
              </p>
            )}
            <div className="mt-6">
              <ReportButton slug={slug} />
            </div>
          </>
        ) : stream.privacy === "invite" ? (
          <InviteOnlyGate />
        ) : (
          <PasscodeGate slug={slug} />
        )}
      </main>
      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-white/50">
          <span className="inline-flex items-center gap-1.5">
            <LogoMark className="size-4" /> Streamed with HearthLive
          </span>
          <Link href="/" className="font-medium text-white/70 underline-offset-4 hover:text-white hover:underline">
            Host your own stream →
          </Link>
        </div>
      </footer>
    </div>
  );
}
