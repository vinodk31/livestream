import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MailOpen, MapPin, MonitorPlay, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accent, PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { formatWhen } from "@/lib/calendar";
import { inviteTheme } from "@/lib/invite-themes";
import { requireUser } from "@/server/auth/session";
import { listInvitations, type InvitationSummary } from "@/server/invites/overview";

export const metadata: Metadata = { title: "Invitations" };

/** A small version of the event's invitation card, in its own design. */
function MiniCard({ inv }: { inv: InvitationSummary }) {
  const t = inviteTheme(inv.inviteTheme);
  return (
    <div className="p-2.5" style={{ background: t.envelope }}>
      <div
        className="grid gap-1.5 rounded-xl px-4 py-5 text-center shadow-md"
        style={{ background: t.paper, color: t.ink, border: `1px solid ${t.accent}55` }}
      >
        <p className="text-[10px] font-semibold tracking-[0.24em] uppercase" style={{ color: t.accent }}>
          {t.kicker}
        </p>
        <p className="line-clamp-2 font-serif text-2xl leading-tight break-words">{inv.title}</p>
        <p className="text-xs" style={{ color: t.muted }}>
          {inv.scheduledAt ? formatWhen(inv.scheduledAt, inv.scheduledTz) : "Date to be announced"}
        </p>
        {inv.venue && (
          <p className="inline-flex items-center justify-center gap-1 text-xs" style={{ color: t.muted }}>
            <MapPin className="size-3 shrink-0" style={{ color: t.accent }} aria-hidden />
            <span className="truncate">{inv.venue}</span>
          </p>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-lg bg-muted/60 px-2 py-1.5 text-center">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className={`text-lg font-semibold tabular-nums ${tone ?? ""}`}>{value}</dd>
    </div>
  );
}

function InvitationTile({ inv }: { inv: InvitationSummary }) {
  const online = inv.guests - inv.inPerson;
  const noReply = inv.guests - inv.yes - inv.maybe - inv.no;
  return (
    <li>
      <Link
        href={`/invitations/${inv.id}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:hover:translate-y-0"
      >
        <MiniCard inv={inv} />
        <div className="grid flex-1 content-start gap-3 p-4">
          {inv.guests === 0 ? (
            <p className="text-sm text-muted-foreground">No guests yet. Add them in person or online.</p>
          ) : (
            <>
              {inv.rsvpEnabled ? (
                <dl className="grid grid-cols-4 gap-1.5">
                  <Stat label="Going" value={inv.yes} tone="text-success" />
                  <Stat label="Maybe" value={inv.maybe} />
                  <Stat label="Can't" value={inv.no} tone="text-muted-foreground" />
                  <Stat label="No reply" value={noReply} tone="text-muted-foreground" />
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">RSVPs are off for this event.</p>
              )}
              <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>
                  {inv.guests} {inv.guests === 1 ? "guest" : "guests"}
                  {inv.rsvpEnabled && inv.people > inv.yes ? ` · ${inv.people} people coming` : ""}
                </span>
                {inv.inPerson > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3" aria-hidden /> {inv.inPerson} in person
                  </span>
                )}
                {online > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <MonitorPlay className="size-3" aria-hidden /> {online} online
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <MailOpen className="size-3" aria-hidden /> {inv.opened} opened
                </span>
              </p>
            </>
          )}
          <p className="mt-auto flex items-center justify-between gap-2 pt-1 text-sm font-medium">
            <span className="truncate text-muted-foreground">{inv.isOwner ? null : `Co-hosting for ${inv.hostName}`}</span>
            <span className="inline-flex items-center gap-1">
              {inv.isOwner ? "Design & guests" : "Guests"}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </p>
        </div>
      </Link>
    </li>
  );
}

export default async function InvitationsPage() {
  const user = await requireUser("/invitations");
  const invitations = await listInvitations(user.id);
  const newButton = (
    <Button asChild className="rounded-full">
      <Link href="/invitations/new">
        <Plus aria-hidden /> New invitation
      </Link>
    </Button>
  );

  return (
    <div className="grid gap-6">
      <PageHeader
        kicker="Invitations"
        title={
          <>
            Invite them <Accent>your way</Accent>
          </>
        }
        description="Design the card, invite guests to come in person or watch online, and see who's coming."
        actions={invitations.length > 0 ? newButton : undefined}
      />
      {invitations.length === 0 ? (
        <EmptyState
          icon={MailOpen}
          title="No invitations yet"
          description="Create an event, pick a card, and send each guest a personal link: RSVP and the venue for those coming in person, RSVP plus the live stream for everyone else."
          action={newButton}
        />
      ) : (
        <ul
          className="il-enter grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          style={{ "--i": 1 } as React.CSSProperties}
          aria-label="Your invitations"
        >
          {invitations.map((inv) => (
            <InvitationTile key={inv.id} inv={inv} />
          ))}
        </ul>
      )}
    </div>
  );
}
