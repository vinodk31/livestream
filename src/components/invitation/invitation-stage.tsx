import { CalendarPlus, MapPin, Radio } from "lucide-react";
import { Countdown } from "@/components/live/countdown";
import type { RsvpView } from "@/lib/rsvp";
import { InvitationCard, InvitationReveal, type InvitationCardProps } from "./invitation-card";
import { RsvpForm } from "./rsvp-form";

export type InvitationStageProps = {
  card: InvitationCardProps;
  schedule: { startsAt: string; icsUrl: string; googleUrl: string } | null;
  /** Present only for guests with a personal link on an event that collects RSVPs. */
  rsvp: { slug: string; initial: RsvpView | null } | null;
};

const chip =
  "inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium transition-colors hover:bg-white/20";

export function mapsUrl(venue: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`;
}

/**
 * What a guest sees before the host goes live: the invitation card arriving in its envelope,
 * then the countdown, calendar links and RSVP. For online guests the same page turns into the
 * stream later; in-person guests see the venue instead and the page stays an invitation.
 */
export function InvitationStage({ card, schedule, rsvp }: InvitationStageProps) {
  const inPerson = !!card.inPerson;
  const venue = card.venue?.trim() || null;
  return (
    <section className="grid items-start gap-10 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-16" aria-label="Invitation">
      <div className="mx-auto w-full max-w-[420px] pt-2">
        <InvitationReveal theme={card.theme}>
          <InvitationCard {...card} />
        </InvitationReveal>
      </div>
      <div className="il-enter grid content-start gap-6 lg:pt-8" style={{ "--i": 4 } as React.CSSProperties}>
        <div className="grid gap-2">
          <p className="text-xs font-semibold tracking-[0.2em] text-amber-300/90 uppercase">
            {card.guestName ? `Welcome, ${card.guestName}` : "You're invited"}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight break-words sm:text-4xl">{card.title}</h1>
          <p className="text-white/65">
            {inPerson
              ? `${card.hostName} would love to see you there in person.`
              : "Watch it live, right here on this page. No app or account needed."}
          </p>
        </div>

        {inPerson && (
          <div className="grid gap-2 rounded-2xl border border-white/10 bg-white/[0.05] p-4">
            <p className="flex items-start gap-2 text-sm">
              <MapPin className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden />
              <span className="break-words">{venue ?? "The host will share the venue soon."}</span>
            </p>
            {venue && (
              <a href={mapsUrl(venue)} target="_blank" rel="noopener noreferrer" className={`${chip} w-fit`}>
                <MapPin className="size-3.5" aria-hidden /> Open in Maps
              </a>
            )}
          </div>
        )}

        {schedule ? (
          <div className="grid justify-items-start gap-3">
            <Countdown startsAt={schedule.startsAt} />
            <div className="flex flex-wrap gap-2">
              <a href={schedule.googleUrl} target="_blank" rel="noopener noreferrer" className={chip}>
                <CalendarPlus className="size-3.5" aria-hidden /> Google Calendar
              </a>
              <a href={schedule.icsUrl} className={chip}>
                <CalendarPlus className="size-3.5" aria-hidden /> Apple / Outlook
              </a>
            </div>
          </div>
        ) : inPerson ? null : (
          <p className="inline-flex items-center gap-2 text-sm text-white/70">
            <Radio className="size-4 text-amber-300" aria-hidden /> The stream starts here as soon as the host goes live.
          </p>
        )}

        {rsvp && <RsvpForm slug={rsvp.slug} hostName={card.hostName} initial={rsvp.initial} inPerson={inPerson} />}

        <p className="text-xs text-white/45">
          {inPerson
            ? "This invitation is just for you. Keep the link to check the details or change your reply."
            : "Keep this page open, or come back to it later. It switches to the live stream by itself."}
        </p>
      </div>
    </section>
  );
}
