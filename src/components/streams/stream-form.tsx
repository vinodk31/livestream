"use client";

import { useActionState, useId, useState } from "react";
import { Check, Globe, ImagePlus, Link2, Loader2, Lock, MailCheck } from "lucide-react";
import type { FormState } from "@/app/(auth)/actions";
import { FormMessage } from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Privacy } from "@/lib/validation/stream";
import { INVITE_THEMES, INVITE_THEME_IDS, inviteTheme, type InviteThemeId } from "@/lib/invite-themes";
import { InvitationCard } from "@/components/invitation/invitation-card";
import { CustomInviteNudge } from "@/components/invitation/custom-invite";
import { customInviteHref } from "@/lib/custom-invite";

const PRIVACY: { value: Privacy; icon: typeof Globe; label: string; hint: string }[] = [
  { value: "unlisted", icon: Link2, label: "Unlisted", hint: "Anyone with the link can watch" },
  { value: "invite", icon: MailCheck, label: "Invite only", hint: "Only guests you invite, each with their own link" },
  { value: "private", icon: Lock, label: "Private", hint: "Link plus a passcode you share" },
  { value: "public", icon: Globe, label: "Public", hint: "Anyone with the link; may be listed later" },
];

export type StreamFormDefaults = {
  title: string;
  description: string;
  privacy: Privacy;
  chatEnabled: boolean;
  recordingEnabled: boolean;
  hasPasscode: boolean;
  /** ISO instant, if scheduled. */
  scheduledAt?: string | null;
  scheduledDurationMin?: number | null;
  inviteTheme?: string;
  inviteMessage?: string;
  /** Existing cover photo (edit mode), for the preview. */
  coverUrl?: string | null;
  rsvpEnabled?: boolean;
};

/** How the invitation shows the start time, in the host's own time zone. */
function formatWhen(d: Date | null): string | null {
  if (!d || Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(d);
}

const DURATIONS = [30, 60, 90, 120, 180, 240];

/** "2026-12-06T19:00" in the browser's own time zone, for <input type="datetime-local">. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const EMPTY: StreamFormDefaults = {
  title: "",
  description: "",
  privacy: "unlisted",
  chatEnabled: true,
  recordingEnabled: true,
  hasPasscode: false,
};

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  return errors?.length ? (
    <p id={id} className="text-sm text-destructive">
      {errors[0]}
    </p>
  ) : null;
}

export function StreamForm({
  action,
  mode,
  defaults = EMPTY,
  hostName,
  contactEmail = null,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  mode: "create" | "edit";
  defaults?: StreamFormDefaults;
  /** Shown on the invitation preview ("Hosted by …"). */
  hostName: string;
  /** Where "Need a custom invite?" requests go; the offer is hidden when unset. */
  contactEmail?: string | null;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" });
  const v = state.values;
  const [privacy, setPrivacy] = useState<Privacy>((v?.privacy as Privacy) || defaults.privacy);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState(v?.title ?? defaults.title);
  const [theme, setTheme] = useState<InviteThemeId>(inviteTheme(v?.inviteTheme ?? defaults.inviteTheme).id);
  const [message, setMessage] = useState(v?.inviteMessage ?? defaults.inviteMessage ?? "");
  const [scheduledLocal, setScheduledLocal] = useState(
    () => v?.scheduledLocal ?? (defaults.scheduledAt ? toLocalInput(defaults.scheduledAt) : ""),
  );
  const scheduledDate = scheduledLocal ? new Date(scheduledLocal) : null;
  const scheduledIso = scheduledDate && !Number.isNaN(scheduledDate.getTime()) ? scheduledDate.toISOString() : "";
  const timeZone = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";
  // Hide a previous thumbnail error once the user picks another file (until the next submit).
  const [thumbErrorFor, setThumbErrorFor] = useState<FormState | null>(null);
  const uid = useId();
  const fe = state.fieldErrors ?? {};
  const ids = {
    title: `${uid}-title`,
    description: `${uid}-description`,
    passcode: `${uid}-passcode`,
    thumbnail: `${uid}-thumb`,
    schedule: `${uid}-schedule`,
    duration: `${uid}-duration`,
  };

  return (
    <form action={formAction} className="grid gap-6" noValidate>
      <FormMessage state={state} />

      <div className="grid gap-2">
        <Label htmlFor={ids.title}>Title</Label>
        <Input
          id={ids.title}
          name="title"
          required
          maxLength={120}
          placeholder="e.g. Meera & Daniel's Wedding"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={fe.title ? true : undefined}
          aria-describedby={fe.title ? `${ids.title}-err` : undefined}
          autoFocus={mode === "create"}
        />
        <FieldError id={`${ids.title}-err`} errors={fe.title} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor={ids.description}>
          Description <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id={ids.description}
          name="description"
          maxLength={2000}
          rows={3}
          placeholder="What's this stream about?"
          defaultValue={v?.description ?? defaults.description}
          aria-invalid={fe.description ? true : undefined}
        />
        <FieldError id={`${ids.description}-err`} errors={fe.description} />
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">
          Schedule <span className="font-normal text-muted-foreground">(optional)</span>
        </legend>
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor={ids.schedule} className="text-xs font-normal text-muted-foreground">
              Starts at
            </Label>
            <Input
              id={ids.schedule}
              name="scheduledLocal"
              type="datetime-local"
              value={scheduledLocal}
              onChange={(e) => setScheduledLocal(e.target.value)}
              className="w-auto"
              suppressHydrationWarning
              aria-invalid={fe.scheduledAt ? true : undefined}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={ids.duration} className="text-xs font-normal text-muted-foreground">
              Expected length
            </Label>
            <select
              id={ids.duration}
              name="scheduledDurationMin"
              defaultValue={String(v?.scheduledDurationMin ?? defaults.scheduledDurationMin ?? 60)}
              disabled={!scheduledLocal}
              className="h-9 rounded-md border bg-background px-2 text-sm disabled:opacity-50"
            >
              {DURATIONS.map((m) => (
                <option key={m} value={m}>
                  {m < 60 ? `${m} min` : `${m / 60} hour${m > 60 ? "s" : ""}`}
                </option>
              ))}
            </select>
          </div>
          {scheduledLocal && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setScheduledLocal("")}>
              Clear
            </Button>
          )}
        </div>
        <input type="hidden" name="scheduledAt" value={scheduledIso} suppressHydrationWarning />
        <input type="hidden" name="scheduledTz" value={timeZone} suppressHydrationWarning />
        <FieldError id={`${ids.schedule}-err`} errors={fe.scheduledAt} />
        <p className="text-xs text-muted-foreground">
          Viewers see a countdown and can add it to their calendar. Guest invites include a calendar file.
        </p>
      </fieldset>

      {mode === "create" && (
        <div className="grid gap-2">
          <Label htmlFor={ids.thumbnail}>
            Cover photo <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <label
            htmlFor={ids.thumbnail}
            className="flex cursor-pointer items-center gap-4 rounded-lg border border-dashed p-3 hover:bg-accent/50 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50"
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
              <img src={preview} alt="" className="aspect-video w-32 rounded-md object-cover" />
            ) : (
              <span className="flex aspect-video w-32 items-center justify-center rounded-md bg-muted">
                <ImagePlus className="size-5 text-muted-foreground" aria-hidden />
              </span>
            )}
            <span className="text-sm text-muted-foreground">
              {preview ? "Choose a different image" : "Choose an image"}
              <br />
              <span className="text-xs">Shown on the invitation and before you go live. JPEG, PNG or WebP, up to 2 MB.</span>
            </span>
            <input
              id={ids.thumbnail}
              name="thumbnail"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-invalid={fe.thumbnail ? true : undefined}
              onChange={(e) => {
                const f = e.target.files?.[0];
                setThumbErrorFor(state);
                setPreview((old) => {
                  if (old) URL.revokeObjectURL(old);
                  return f ? URL.createObjectURL(f) : null;
                });
              }}
            />
          </label>
          <FieldError id={`${ids.thumbnail}-err`} errors={thumbErrorFor === state ? undefined : fe.thumbnail} />
        </div>
      )}

      <fieldset className="grid gap-4 rounded-2xl border bg-muted/40 p-4 sm:p-5">
        <legend className="sr-only">Invitation</legend>
        <div aria-hidden className="grid gap-0.5">
          <p className="text-sm font-semibold">Invitation</p>
          <p className="text-xs text-muted-foreground">
            Guests see this card on their link before you go live, then the same link plays the stream.
          </p>
        </div>
        <div role="radiogroup" aria-label="Invitation design" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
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
          <FieldError id={`${uid}-msg-err`} errors={fe.inviteMessage} />
        </div>
        <Switch
          id={`${uid}-rsvp`}
          name="rsvpEnabled"
          defaultChecked={v ? v.rsvpEnabled === "on" : (defaults.rsvpEnabled ?? true)}
          label="Ask guests to RSVP"
          description="Guests with a personal link can say if they'll watch, and leave you a note."
        />
        <div className="grid gap-2">
          <p className="text-xs font-medium text-muted-foreground">Preview</p>
          <div className="flex justify-center rounded-xl bg-neutral-950 bg-[radial-gradient(70%_60%_at_50%_30%,oklch(0.63_0.24_29/0.35),transparent_70%)] p-5 sm:p-8">
            <InvitationCard
              theme={theme}
              title={title.trim() || "Your event"}
              hostName={hostName}
              when={formatWhen(scheduledDate)}
              message={message}
              coverUrl={preview ?? defaults.coverUrl ?? null}
              className="max-w-sm"
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Who can watch?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {PRIVACY.map(({ value, icon: Icon, label, hint }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                privacy === value ? "border-primary bg-accent" : "hover:bg-accent/50",
              )}
            >
              <input
                type="radio"
                name="privacy"
                value={value}
                checked={privacy === value}
                onChange={() => setPrivacy(value)}
                className="sr-only"
              />
              <span className="flex items-center gap-2 text-sm font-medium">
                <Icon className="size-4" aria-hidden /> {label}
              </span>
              <span className="text-xs text-muted-foreground">{hint}</span>
            </label>
          ))}
        </div>
        <FieldError id={`${uid}-privacy-err`} errors={fe.privacy} />
      </fieldset>

      {privacy === "private" && (
        <div className="grid gap-2">
          <Label htmlFor={ids.passcode}>{defaults.hasPasscode ? "New passcode" : "Viewer passcode"}</Label>
          <Input
            id={ids.passcode}
            name="passcode"
            autoComplete="off"
            minLength={4}
            maxLength={32}
            placeholder={defaults.hasPasscode ? "Leave blank to keep the current passcode" : "At least 4 characters"}
            aria-invalid={fe.passcode ? true : undefined}
            aria-describedby={`${ids.passcode}-hint`}
          />
          {fe.passcode ? (
            <FieldError id={`${ids.passcode}-hint`} errors={fe.passcode} />
          ) : (
            <p id={`${ids.passcode}-hint`} className="text-xs text-muted-foreground">
              Viewers enter this once before watching. Share it alongside the link.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-2">
        <Switch
          id={`${uid}-chat`}
          name="chatEnabled"
          defaultChecked={v ? v.chatEnabled === "on" : defaults.chatEnabled}
          label="Live chat"
          description="Viewers can send messages during the stream."
        />
        <Switch
          id={`${uid}-rec`}
          name="recordingEnabled"
          defaultChecked={v ? v.recordingEnabled === "on" : defaults.recordingEnabled}
          label="Record the stream"
          description="Save a replay you can share after the stream ends."
        />
      </div>

      <Button type="submit" disabled={pending} className="w-full sm:w-fit">
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {mode === "create" ? "Create stream" : "Save changes"}
      </Button>
    </form>
  );
}
