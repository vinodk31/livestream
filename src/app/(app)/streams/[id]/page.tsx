import { legalDetails } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleCheck, Download, Eye, Radio } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyField } from "@/components/streams/copy-field";
import { DangerZone } from "@/components/streams/danger-zone";
import { PrivacyBadge, StatusBadge } from "@/components/streams/stream-badges";
import { StreamForm } from "@/components/streams/stream-form";
import { StreamThumb } from "@/components/streams/stream-row";
import { ThumbnailEditor } from "@/components/streams/thumbnail-editor";
import { formatCount, formatDuration, formatRelative } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import { StreamError } from "@/server/streams/service";
import { getStreamAccess } from "@/server/streams/access";
import { listCohosts, listGuests } from "@/server/invites/service";
import { getDb } from "@/server/db";
import { streamMembers, users } from "@/server/db/schema";
import { and, eq } from "drizzle-orm";
import { planFor } from "@/lib/plans";
import { formatWhen } from "@/lib/calendar";
import { GuestManager } from "@/components/invites/guest-manager";
import { CohostManager } from "@/components/invites/cohost-manager";
import { LeaveStreamButton } from "@/components/invites/leave-stream-button";
import { qrSvg, watchUrl } from "@/server/streams/share";
import { getStreamStats } from "@/server/streams/queries";
import { listRecordings } from "@/server/streams/recording-service";
import { isRecordingConfigured } from "@/server/recordings";
import { RecordingsList } from "@/components/streams/recordings-list";
import { updateStreamAction } from "../actions";

export const metadata: Metadata = { title: "Stream" };

export default async function StreamDetailsPage({ params, searchParams }: PageProps<"/streams/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/streams/${id}`);
  const { stream, role } = await getStreamAccess(id, user.id).catch((err) => {
    if (err instanceof StreamError) notFound();
    throw err;
  });
  const isOwner = role === "owner";

  const url = watchUrl(stream.slug);
  const [svg, stats, recordings, guests, cohosts, owner, membership] = await Promise.all([
    qrSvg(url),
    getStreamStats(stream.id),
    isRecordingConfigured() ? listRecordings(stream.id) : Promise.resolve([]),
    listGuests(stream.id, user.id),
    isOwner ? listCohosts(stream.id, user.id) : Promise.resolve([]),
    getDb()
      .select({ name: users.name, plan: users.plan, planExpiresAt: users.planExpiresAt })
      .from(users)
      .where(eq(users.id, stream.hostId))
      .then((r) => r[0]),
    isOwner
      ? Promise.resolve(undefined)
      : getDb()
          .select({ id: streamMembers.id })
          .from(streamMembers)
          .where(and(eq(streamMembers.streamId, stream.id), eq(streamMembers.userId, user.id)))
          .then((r) => r[0]),
  ]);
  const now = new Date();

  return (
    <div className="grid gap-6">
      <Link
        href="/streams"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> My Streams
      </Link>
      {sp.created === "1" && (
        <Alert variant="success">
          <CircleCheck />
          <AlertDescription>
            Stream created. Share the link below. Viewers will see a waiting screen until you go live.
          </AlertDescription>
        </Alert>
      )}
      {sp.joined === "1" && (
        <Alert variant="success">
          <CircleCheck />
          <AlertDescription>You&apos;re now a co-host of this stream.</AlertDescription>
        </Alert>
      )}
      {!isOwner && (
        <Alert>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>You&apos;re a co-host. {owner?.name ?? "The owner"} owns this stream and controls its settings.</span>
            {membership && <LeaveStreamButton memberId={membership.id} />}
          </AlertDescription>
        </Alert>
      )}
      {stream.disabledAt && (
        <Alert variant="destructive">
          <AlertDescription>
            This stream was disabled by an administrator{stream.disabledReason ? `: ${stream.disabledReason}` : "."}
          </AlertDescription>
        </Alert>
      )}

      <div className="il-enter flex flex-wrap items-center gap-5">
        <StreamThumb title={stream.title} url={stream.thumbnailUrl} className="hidden w-40 shadow-lg shadow-black/10 sm:block" />
        <div className="grid min-w-0 flex-1 gap-2">
          <h1 className="text-3xl font-semibold tracking-tight break-words sm:text-4xl">{stream.title}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <StatusBadge status={stream.status} disabled={stream.disabledAt != null} />
            <PrivacyBadge privacy={stream.privacy} />
            <span>
              {stream.scheduledAt && stream.scheduledAt > now && stream.status !== "live"
                ? `Scheduled for ${formatWhen(stream.scheduledAt, stream.scheduledTz)}`
                : stream.lastLiveAt
                  ? `Last live ${formatRelative(stream.lastLiveAt, now)}`
                  : `Created ${formatRelative(stream.createdAt, now)}`}
            </span>
          </div>
        </div>
        <Button variant="live" size="lg" asChild className="rounded-full px-6">
          <Link href={`/studio/${stream.id}`}>
            <Radio aria-hidden /> {stream.status === "live" ? "Open studio" : "Go live"}
          </Link>
        </Button>
      </div>

      <div className="il-enter grid gap-6 lg:grid-cols-3" style={{ "--i": 1 } as React.CSSProperties}>
        <div className="grid gap-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Share with viewers</CardTitle>
              <CardDescription>
                {stream.privacy === "invite"
                  ? "Invite only: this link shows guests a locked page. Send each guest their personal link from the Guests list below."
                  : stream.privacy === "private"
                    ? "Viewers need this link and the passcode, or a personal invite link. No account or app needed."
                    : "Anyone with this link can watch. No account or app needed."}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <CopyField value={url} label="Viewer link" />
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                <div
                  className="size-40 shrink-0 rounded-2xl border bg-white p-2 shadow-sm [&>svg]:size-full"
                  role="img"
                  aria-label={`QR code for ${url}`}
                  dangerouslySetInnerHTML={{ __html: svg }}
                />
                <div className="grid gap-3 text-sm">
                  <p className="text-muted-foreground">
                    Put the QR code on a slide, poster or printed program. Scanning it opens the stream on any phone.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <a href={`/streams/${stream.id}/qr?format=png`} download>
                        <Download aria-hidden /> PNG
                      </a>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <a href={`/streams/${stream.id}/qr?format=svg`} download>
                        <Download aria-hidden /> SVG
                      </a>
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card id="guests">
            <CardHeader>
              <CardTitle>Guests & RSVPs</CardTitle>
              <CardDescription>
                Invite people with a personal link. They&apos;ll get a &ldquo;we&apos;re live&rdquo; email when the broadcast
                starts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GuestManager
                streamId={stream.id}
                streamTitle={stream.title}
                hostName={owner?.name ?? user.name}
                rsvpEnabled={stream.rsvpEnabled}
                emailInvites={planFor(owner).emailInvites}
                inviteOnly={stream.privacy === "invite"}
                guests={guests.map((g) => ({
                  id: g.id,
                  name: g.name,
                  email: g.email,
                  link: g.link,
                  emailedAt: g.emailedAt?.toISOString() ?? null,
                  emailError: g.emailError,
                  firstOpenedAt: g.firstOpenedAt?.toISOString() ?? null,
                  openCount: g.openCount,
                  revokedAt: g.revokedAt?.toISOString() ?? null,
                  watched: g.watched,
                  rsvp: g.rsvp,
                  rsvpPartySize: g.rsvpPartySize,
                  rsvpNote: g.rsvpNote,
                }))}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recordings</CardTitle>
              <CardDescription>The latest replay plays automatically on the viewer link after a broadcast ends.</CardDescription>
            </CardHeader>
            <CardContent>
              <RecordingsList
                streamId={stream.id}
                rows={recordings}
                configured={isRecordingConfigured()}
                recordingEnabled={stream.recordingEnabled}
                canDelete={isOwner}
                canDownload={planFor(owner).recordingDownload}
              />
            </CardContent>
          </Card>

          {isOwner && (
            <Card>
              <CardHeader>
                <CardTitle>Event & invitation</CardTitle>
                <CardDescription>Changes apply immediately, even while live.</CardDescription>
              </CardHeader>
              <CardContent>
                <StreamForm
                  mode="edit"
                  contactEmail={legalDetails().email}
                  action={updateStreamAction.bind(null, stream.id)}
                  defaults={{
                    title: stream.title,
                    description: stream.description ?? "",
                    privacy: stream.privacy,
                    chatEnabled: stream.chatEnabled,
                    recordingEnabled: stream.recordingEnabled,
                    hasPasscode: stream.passcodeHash != null,
                    scheduledAt: stream.scheduledAt?.toISOString() ?? null,
                    scheduledDurationMin: stream.scheduledDurationMin,
                    inviteTheme: stream.inviteTheme,
                    inviteMessage: stream.inviteMessage ?? "",
                    rsvpEnabled: stream.rsvpEnabled,
                    coverUrl: stream.thumbnailUrl,
                  }}
                  hostName={owner?.name ?? user.name}
                />
              </CardContent>
            </Card>
          )}
        </div>

        <div className="grid content-start gap-6">
          {isOwner && (
            <Card>
              <CardHeader>
                <CardTitle>Thumbnail</CardTitle>
                <CardDescription>Shown on the viewer page before you go live.</CardDescription>
              </CardHeader>
              <CardContent>
                <ThumbnailEditor streamId={stream.id} title={stream.title} url={stream.thumbnailUrl} />
              </CardContent>
            </Card>
          )}
          {isOwner && (
            <Card id="cohosts">
              <CardHeader>
                <CardTitle>Co-hosts</CardTitle>
              </CardHeader>
              <CardContent>
                <CohostManager
                  streamId={stream.id}
                  max={planFor(owner).maxCohostsPerStream}
                  cohosts={cohosts.map((c) => ({
                    id: c.id,
                    email: c.email,
                    name: c.name,
                    accepted: c.acceptedAt != null,
                    emailError: c.emailError,
                    link: c.link,
                  }))}
                />
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="size-4" aria-hidden /> Stats
              </CardTitle>
              <CardDescription>All broadcasts of this stream.</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-3 text-sm [&>div]:rounded-xl [&>div]:bg-muted/60 [&>div]:p-3">
                <div>
                  <dt className="text-muted-foreground">Views</dt>
                  <dd className="text-xl font-semibold tabular-nums">{formatCount(stats.views)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Peak viewers</dt>
                  <dd className="text-xl font-semibold tabular-nums">{formatCount(stats.peakViewers)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Watch time</dt>
                  <dd className="text-xl font-semibold tabular-nums">{formatDuration(stats.watchSeconds)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Broadcasts</dt>
                  <dd className="text-xl font-semibold tabular-nums">{stats.broadcasts}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>

      {isOwner && (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle>Danger zone</CardTitle>
          </CardHeader>
          <CardContent>
            <DangerZone streamId={stream.id} isLive={stream.status === "live"} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
