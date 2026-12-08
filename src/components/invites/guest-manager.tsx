"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Check,
  Copy,
  Loader2,
  MailWarning,
  MapPin,
  MonitorPlay,
  Quote,
  RotateCcw,
  Send,
  Trash2,
  UserX,
} from "lucide-react";
import type { FormState } from "@/app/(auth)/actions";
import {
  addGuestsAction,
  removeGuestAction,
  resendGuestAction,
  revokeGuestAction,
  setGuestAttendanceAction,
} from "@/app/(app)/streams/actions";
import { FormMessage } from "@/components/auth/form-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ShareButtons } from "@/components/share/share-buttons";

export type GuestView = {
  id: string;
  name: string | null;
  email: string | null;
  link: string;
  emailedAt: string | null;
  emailError: string | null;
  firstOpenedAt: string | null;
  openCount: number;
  revokedAt: string | null;
  watched: boolean;
  rsvp: "yes" | "maybe" | "no" | null;
  rsvpPartySize: number | null;
  rsvpNote: string | null;
  attendance: "online" | "in_person";
};

const RSVP_BADGE = {
  yes: { label: "Going", className: "border-transparent bg-success/15 text-success" },
  maybe: { label: "Maybe", className: "border-transparent bg-warning/20 text-foreground" },
  no: { label: "Can't make it", className: "border-transparent bg-muted text-muted-foreground" },
} as const;

/** The ready-to-send personal invitation for WhatsApp, text messages and other apps. */
export function inviteText(g: Pick<GuestView, "name" | "link" | "attendance">, title: string, hostName: string, venue?: string | null): string {
  const hi = g.name ? `Hi ${g.name}! ` : "Hi! ";
  return g.attendance === "in_person"
    ? `${hi}${hostName} would love to see you at "${title}"${venue ? ` (${venue})` : ""}. Here's your personal invitation, please RSVP: ${g.link}`
    : `${hi}${hostName} would love you to join "${title}" live. Here's your personal invitation (just tap, no app needed): ${g.link}`;
}

const goingPeople = (gs: GuestView[]) => gs.filter((g) => g.rsvp === "yes").reduce((n, g) => n + (g.rsvpPartySize ?? 1), 0);

function RsvpSummary({ guests }: { guests: GuestView[] }) {
  const active = guests.filter((g) => !g.revokedAt);
  const count = (r: GuestView["rsvp"]) => active.filter((g) => g.rsvp === r).length;
  const people = goingPeople(active);
  const inPerson = active.filter((g) => g.attendance === "in_person");
  const online = active.filter((g) => g.attendance === "online");
  const tiles = [
    { label: "Going", value: count("yes"), hint: people > count("yes") ? `${people} people` : undefined, tone: "text-success" },
    { label: "Maybe", value: count("maybe"), tone: "text-foreground" },
    { label: "Can't make it", value: count("no"), tone: "text-muted-foreground" },
    { label: "No reply yet", value: count(null), tone: "text-muted-foreground" },
  ];
  return (
    <div className="grid gap-2">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-xl bg-muted/60 p-3">
            <dt className="text-xs text-muted-foreground">{t.label}</dt>
            <dd className={`text-2xl font-semibold tabular-nums ${t.tone}`}>
              {t.value}
              {t.hint && <span className="ml-1.5 text-xs font-normal text-muted-foreground">· {t.hint}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {inPerson.length > 0 && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden /> In person: {inPerson.length} invited ·{" "}
            <strong className="font-medium text-foreground">{goingPeople(inPerson)} coming</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <MonitorPlay className="size-3.5" aria-hidden /> Online: {online.length} invited ·{" "}
            <strong className="font-medium text-foreground">{goingPeople(online)} watching</strong>
          </span>
        </p>
      )}
    </div>
  );
}

function AttendanceBadge({ attendance }: { attendance: GuestView["attendance"] }) {
  return attendance === "in_person" ? (
    <Badge variant="outline" className="gap-1 border-amber-500/40 text-amber-700 dark:text-amber-300">
      <MapPin aria-hidden /> In person
    </Badge>
  ) : (
    <Badge variant="outline" className="gap-1">
      <MonitorPlay aria-hidden /> Online
    </Badge>
  );
}

function CopyLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(link).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Copied" : "Copy link"}
    </Button>
  );
}

function RowAction({
  label,
  icon,
  run,
  confirmText,
  danger,
}: {
  label: string;
  icon: React.ReactNode;
  run: () => Promise<FormState>;
  confirmText?: string;
  danger?: boolean;
}) {
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={pending}
      className={danger ? "text-destructive" : undefined}
      onClick={() => {
        if (confirmText && !confirm(confirmText)) return;
        start(async () => {
          await run();
        });
      }}
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : icon} {label}
    </Button>
  );
}

export function GuestManager({
  streamId,
  streamTitle,
  hostName,
  rsvpEnabled,
  emailInvites = true,
  guests,
  inviteOnly,
  venue = null,
}: {
  streamId: string;
  streamTitle: string;
  hostName: string;
  rsvpEnabled: boolean;
  /** Whether the owner's plan includes email invitations (Basic and Plus). */
  emailInvites?: boolean;
  guests: GuestView[];
  inviteOnly: boolean;
  /** Event venue, quoted in in-person WhatsApp messages. */
  venue?: string | null;
}) {
  const [state, action, pending] = useActionState(addGuestsAction.bind(null, streamId), { status: "idle" } as FormState);
  const [attendance, setAttendance] = useState<GuestView["attendance"]>("online");
  const now = new Date();
  const opened = guests.filter((g) => g.firstOpenedAt).length;
  const watched = guests.filter((g) => g.watched).length;

  return (
    <div className="grid gap-5">
      {rsvpEnabled && guests.length > 0 && <RsvpSummary guests={guests} />}
      <form action={action} className="grid gap-3" key={state.status === "success" ? state.message : "form"}>
        <FormMessage state={state} />
        <div className="grid gap-2">
          <Label htmlFor="guest-list">Add guests</Label>
          <Textarea
            id="guest-list"
            name="guests"
            rows={3}
            defaultValue={state.values?.guests}
            placeholder={"One per line:\nPriya Sharma <priya@example.com>\narjun@example.com\nGrandma (link only, no email)"}
          />
          <p className="text-xs text-muted-foreground">
            Each guest gets a personal link. Names without an email get a link you can send yourself (WhatsApp, SMS).
          </p>
        </div>
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">These guests will…</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                {
                  id: "online",
                  icon: MonitorPlay,
                  label: "Watch online",
                  hint: `RSVP plus the live link${inviteOnly ? "" : ", no passcode needed"}`,
                },
                { id: "in_person", icon: MapPin, label: "Attend in person", hint: "RSVP and the venue. No stream link." },
              ] as const
            ).map(({ id, icon: Icon, label, hint }) => (
              <label
                key={id}
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                  attendance === id ? "border-primary bg-accent" : "hover:bg-accent/50",
                )}
              >
                <input
                  type="radio"
                  name="attendance"
                  value={id}
                  checked={attendance === id}
                  onChange={() => setAttendance(id)}
                  className="sr-only"
                />
                <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span className="grid gap-0.5">
                  <span className="text-sm font-medium">{label}</span>
                  <span className="text-xs text-muted-foreground">{hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-4">
          {emailInvites ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="sendEmails" defaultChecked className="size-4" /> Email invitations now
            </label>
          ) : (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" disabled className="size-4" aria-label="Email invitations (Basic and Plus plans)" />
              Email invitations
              <Link
                href="/settings#plan"
                className="rounded-full bg-live/10 px-2 py-0.5 text-xs font-semibold text-live hover:bg-live/15"
              >
                Basic &amp; Plus
              </Link>
            </p>
          )}
          <Button type="submit" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" aria-hidden />} Add guests
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Prefer WhatsApp or text? Add guests by name, then tap <strong className="font-medium text-foreground">WhatsApp</strong> or{" "}
          <strong className="font-medium text-foreground">Text</strong> next to each one. The message and their personal link are
          written for you.
        </p>
      </form>

      {guests.length > 0 && (
        <div className="grid gap-2">
          <p className="text-xs text-muted-foreground">
            {guests.length} invited · {opened} opened their link · {watched} watched live
          </p>
          <ul className="divide-y rounded-lg border">
            {guests.map((g) => (
              <li key={g.id} className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="grid min-w-0 gap-1 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{g.name ?? g.email}</span>
                    {g.name && g.email && <span className="truncate text-muted-foreground">{g.email}</span>}
                    <AttendanceBadge attendance={g.attendance} />
                    {rsvpEnabled && g.rsvp && !g.revokedAt && (
                      <Badge className={RSVP_BADGE[g.rsvp].className}>
                        {RSVP_BADGE[g.rsvp].label}
                        {g.rsvp === "yes" && g.rsvpPartySize && g.rsvpPartySize > 1 ? ` · ${g.rsvpPartySize}` : ""}
                      </Badge>
                    )}
                    {g.revokedAt ? (
                      <Badge variant="destructive">Revoked</Badge>
                    ) : g.watched ? (
                      <Badge variant="live">Watched</Badge>
                    ) : g.firstOpenedAt ? (
                      <Badge variant="secondary">Opened</Badge>
                    ) : (
                      <Badge variant="outline">Not opened</Badge>
                    )}
                  </div>
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                    {g.emailError ? (
                      <span className="inline-flex items-center gap-1 text-destructive">
                        <MailWarning className="size-3" aria-hidden /> {g.emailError}
                      </span>
                    ) : g.emailedAt ? (
                      <span>Emailed {formatRelative(new Date(g.emailedAt), now)}</span>
                    ) : g.email ? (
                      <span>Not emailed yet</span>
                    ) : (
                      <span>Link only</span>
                    )}
                    {g.firstOpenedAt && (
                      <span>
                        · first opened {formatRelative(new Date(g.firstOpenedAt), now)}
                        {g.openCount > 1 ? ` · ${g.openCount} opens` : ""}
                      </span>
                    )}
                  </p>
                  {g.rsvpNote && (
                    <p className="flex items-start gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-sm text-foreground/85">
                      <Quote className="mt-0.5 size-3.5 shrink-0 text-live" aria-hidden />
                      <span className="font-serif text-base italic">{g.rsvpNote}</span>
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  {!g.revokedAt && <CopyLink link={g.link} />}
                  {!g.revokedAt && (
                    <ShareButtons text={inviteText(g, streamTitle, hostName, venue)} title={streamTitle} className="contents" />
                  )}
                  {!g.revokedAt && g.email && emailInvites && (
                    <RowAction
                      label={g.emailedAt ? "Resend" : "Send"}
                      icon={<Send aria-hidden />}
                      run={() => resendGuestAction(streamId, g.id)}
                    />
                  )}
                  <RowAction
                    label={g.attendance === "in_person" ? "Make online" : "Make in person"}
                    icon={<ArrowLeftRight aria-hidden />}
                    run={() => setGuestAttendanceAction(streamId, g.id, g.attendance === "in_person" ? "online" : "in_person")}
                  />
                  {g.revokedAt ? (
                    <RowAction
                      label="Restore"
                      icon={<RotateCcw aria-hidden />}
                      run={() => revokeGuestAction(streamId, g.id, false)}
                    />
                  ) : (
                    <RowAction
                      label="Revoke"
                      icon={<UserX aria-hidden />}
                      confirmText="Revoke this guest's link? It stops working the next time they open the page."
                      run={() => revokeGuestAction(streamId, g.id, true)}
                    />
                  )}
                  <RowAction
                    label="Remove"
                    icon={<Trash2 aria-hidden />}
                    danger
                    confirmText="Remove this guest from the list? Their link stops working."
                    run={() => removeGuestAction(streamId, g.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
