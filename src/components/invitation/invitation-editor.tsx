"use client";

import { useActionState, useId, useState } from "react";
import { Check, Loader2, MapPin, MonitorPlay } from "lucide-react";
import type { FormState } from "@/app/(auth)/actions";
import { updateInvitationAction } from "@/app/(app)/streams/actions";
import { FormMessage } from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { customInviteHref } from "@/lib/custom-invite";
import { INVITE_THEMES, INVITE_THEME_IDS, inviteTheme, type InviteThemeId } from "@/lib/invite-themes";
import { cn } from "@/lib/utils";
import { CustomInviteNudge } from "./custom-invite";
import { InvitationCard } from "./invitation-card";

export type InvitationEditorDefaults = {
  theme: string;
  message: string;
  venue: string;
  rsvpEnabled: boolean;
};

/**
 * The Invitations tab's design form: card design, message, venue and RSVP, with a live
 * preview that can show either version of the card (online guests or in-person guests).
 */
export function InvitationEditor({
  streamId,
  title,
  hostName,
  when,
  coverUrl,
  contactEmail,
  defaults,
}: {
  streamId: string;
  title: string;
  hostName: string;
  /** Pre-formatted start time, or null if not scheduled. */
  when: string | null;
  coverUrl: string | null;
  contactEmail: string | null;
  defaults: InvitationEditorDefaults;
}) {
  const [state, formAction, pending] = useActionState(updateInvitationAction.bind(null, streamId), {
    status: "idle",
  } as FormState);
  const v = state.values;
  const [theme, setTheme] = useState<InviteThemeId>(inviteTheme(v?.inviteTheme ?? defaults.theme).id);
  const [message, setMessage] = useState(v?.inviteMessage ?? defaults.message);
  const [venue, setVenue] = useState(v?.venue ?? defaults.venue);
  const [previewAs, setPreviewAs] = useState<"online" | "in_person">("online");
  const uid = useId();
  const fe = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:items-start" noValidate>
      <div className="grid content-start gap-5">
        <FormMessage state={state} />
        <div className="grid gap-2">
          <p className="text-sm font-medium" id={`${uid}-design`}>
            Design
          </p>
          <div
            role="radiogroup"
            aria-labelledby={`${uid}-design`}
            className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5"
          >
            {INVITE_THEME_IDS.map((id) => {
              const t = INVITE_THEMES[id];
              const on = theme === id;
              return (
                <label
                  key={id}
                  className={cn(
                    "group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-background text-left transition-all has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                    on
                      ? "border-foreground ring-1 ring-foreground"
                      : "hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0",
                  )}
                >
                  <input
                    type="radio"
                    name="inviteTheme"
                    value={id}
                    checked={on}
                    onChange={() => setTheme(id)}
                    className="sr-only"
                  />
                  <span className="flex h-14 items-center justify-center" style={{ background: t.envelope }} aria-hidden>
                    <span
                      className="grid h-10 w-8 place-items-center rounded-[4px] shadow-sm"
                      style={{ background: t.paper, border: `1px solid ${t.accent}66` }}
                    >
                      <span className="h-px w-4" style={{ background: t.accent }} />
                    </span>
                  </span>
                  <span className="px-2.5 py-2">
                    <span className="block text-xs font-semibold">{t.label}</span>
                    <span className="block text-[11px] text-muted-foreground">{t.occasion}</span>
                  </span>
                  {on && (
                    <span
                      className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-foreground text-background"
                      aria-hidden
                    >
                      <Check className="size-3" />
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </div>

        <CustomInviteNudge href={customInviteHref(contactEmail, { title, theme: INVITE_THEMES[theme].label })} />

        <div className="grid gap-2">
          <Label htmlFor={`${uid}-msg`}>
            Message on the card <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id={`${uid}-msg`}
            name="inviteMessage"
            maxLength={300}
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={INVITE_THEMES[theme].defaultMessage}
            aria-invalid={fe.inviteMessage ? true : undefined}
          />
          {fe.inviteMessage && <p className="text-sm text-destructive">{fe.inviteMessage[0]}</p>}
        </div>

        <div className="grid gap-2">
          <Label htmlFor={`${uid}-venue`}>
            Venue <span className="font-normal text-muted-foreground">(for in-person guests)</span>
          </Label>
          <Input
            id={`${uid}-venue`}
            name="venue"
            maxLength={300}
            value={venue}
            onChange={(e) => {
              setVenue(e.target.value);
              if (e.target.value) setPreviewAs("in_person");
            }}
            placeholder="e.g. The Leela Palace, Diplomatic Enclave, New Delhi"
            aria-invalid={fe.venue ? true : undefined}
            aria-describedby={`${uid}-venue-hint`}
          />
          {fe.venue ? (
            <p id={`${uid}-venue-hint`} className="text-sm text-destructive">
              {fe.venue[0]}
            </p>
          ) : (
            <p id={`${uid}-venue-hint`} className="text-xs text-muted-foreground">
              Guests you mark <strong className="font-medium text-foreground">In person</strong> see this with a map link and no
              stream. Guests marked <strong className="font-medium text-foreground">Online</strong> get the live link.
            </p>
          )}
        </div>

        <Switch
          id={`${uid}-rsvp`}
          name="rsvpEnabled"
          defaultChecked={v ? v.rsvpEnabled === "on" : defaults.rsvpEnabled}
          label="Ask guests to RSVP"
          description="Each guest can say if they're coming, how many are with them, and leave you a note."
        />

        <Button type="submit" disabled={pending} className="w-full sm:w-fit">
          {pending && <Loader2 className="animate-spin" aria-hidden />} Save invitation
        </Button>
      </div>

      <div className="grid gap-3 lg:sticky lg:top-20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">Preview</p>
          <div role="group" aria-label="Preview as" className="inline-flex rounded-full border bg-muted/60 p-0.5 text-xs">
            {(
              [
                { id: "online", label: "Online guest", icon: MonitorPlay },
                { id: "in_person", label: "In-person guest", icon: MapPin },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={previewAs === id}
                onClick={() => setPreviewAs(id)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition-colors",
                  previewAs === id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" aria-hidden /> {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-center rounded-xl bg-neutral-950 bg-[radial-gradient(70%_60%_at_50%_30%,oklch(0.63_0.24_29/0.35),transparent_70%)] p-5 sm:p-8">
          <InvitationCard
            theme={theme}
            title={title}
            hostName={hostName}
            when={when}
            message={message}
            coverUrl={coverUrl}
            inPerson={previewAs === "in_person"}
            venue={venue}
            className="max-w-sm"
          />
        </div>
      </div>
    </form>
  );
}
