import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { CircleCheck, Radio, Settings2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/app/page-header";
import { InvitationEditor } from "@/components/invitation/invitation-editor";
import { GuestManager } from "@/components/invites/guest-manager";
import { PrivacyBadge, StatusBadge } from "@/components/streams/stream-badges";
import { formatWhen } from "@/lib/calendar";
import { planFor } from "@/lib/plans";
import { legalDetails } from "@/lib/site";
import { requireUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { users } from "@/server/db/schema";
import { listGuests } from "@/server/invites/service";
import { getStreamAccess } from "@/server/streams/access";
import { StreamError } from "@/server/streams/service";

export const metadata: Metadata = { title: "Invitation" };

export default async function InvitationPage({ params, searchParams }: PageProps<"/invitations/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/invitations/${id}`);
  const { stream, role } = await getStreamAccess(id, user.id).catch((err) => {
    if (err instanceof StreamError) notFound();
    throw err;
  });
  const isOwner = role === "owner";
  const [guests, owner] = await Promise.all([
    listGuests(stream.id, user.id),
    getDb()
      .select({ name: users.name, plan: users.plan, planExpiresAt: users.planExpiresAt })
      .from(users)
      .where(eq(users.id, stream.hostId))
      .then((r) => r[0]),
  ]);
  const hostName = owner?.name ?? user.name;
  const when = stream.scheduledAt ? formatWhen(stream.scheduledAt, stream.scheduledTz) : null;

  return (
    <div className="grid gap-6">
      {sp.created === "1" && (
        <Alert variant="success">
          <CircleCheck />
          <AlertDescription>Event created. Pick a design and add the venue, then invite your guests below.</AlertDescription>
        </Alert>
      )}
      <PageHeader
        back={{ href: "/invitations", label: "Invitations" }}
        kicker={
          <span className="inline-flex flex-wrap items-center gap-2">
            Invitation
            <StatusBadge status={stream.status} disabled={stream.disabledAt != null} />
            <PrivacyBadge privacy={stream.privacy} />
          </span>
        }
        title={<span className="break-words">{stream.title}</span>}
        description={when ? `${when}${stream.venue ? ` · ${stream.venue}` : ""}` : (stream.venue ?? "No date set yet.")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild className="rounded-full">
              <Link href={`/streams/${stream.id}`}>
                <Settings2 aria-hidden /> Event settings
              </Link>
            </Button>
            <Button variant="live" asChild className="rounded-full">
              <Link href={`/studio/${stream.id}`}>
                <Radio aria-hidden /> {stream.status === "live" ? "Open studio" : "Go live"}
              </Link>
            </Button>
          </div>
        }
      />

      {isOwner ? (
        <Card className="il-enter" style={{ "--i": 1 } as React.CSSProperties}>
          <CardHeader>
            <CardTitle>Invitation card</CardTitle>
            <CardDescription>
              One design for everyone. Guests coming in person see the venue; guests watching online get the live link.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InvitationEditor
              streamId={stream.id}
              title={stream.title}
              hostName={hostName}
              when={when}
              coverUrl={stream.thumbnailUrl}
              contactEmail={legalDetails().email}
              defaults={{
                theme: stream.inviteTheme,
                message: stream.inviteMessage ?? "",
                venue: stream.venue ?? "",
                rsvpEnabled: stream.rsvpEnabled,
              }}
            />
          </CardContent>
        </Card>
      ) : (
        <Alert>
          <AlertDescription>
            You&apos;re a co-host. {hostName} designs the invitation; you can add and manage guests.
          </AlertDescription>
        </Alert>
      )}

      <Card id="guests" className="il-enter" style={{ "--i": 2 } as React.CSSProperties}>
        <CardHeader>
          <CardTitle>Guests & RSVPs</CardTitle>
          <CardDescription>
            Choose for each guest: <strong className="font-medium text-foreground">In person</strong> gets the RSVP and the venue;{" "}
            <strong className="font-medium text-foreground">Online</strong> gets the RSVP plus the live stream link and a
            &ldquo;we&apos;re live&rdquo; alert.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GuestManager
            streamId={stream.id}
            streamTitle={stream.title}
            hostName={hostName}
            rsvpEnabled={stream.rsvpEnabled}
            emailInvites={planFor(owner).emailInvites}
            inviteOnly={stream.privacy === "invite"}
            venue={stream.venue}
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
              attendance: g.attendance,
            }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
