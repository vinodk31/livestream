"use client";

import { useActionState, useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, Globe, ImagePlus, Link2, Loader2, Lock, Mail, MailCheck } from "lucide-react";
import type { FormState } from "@/app/(auth)/actions";
import { FormMessage } from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Privacy } from "@/lib/validation/stream";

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
};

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
  next,
  invitationHref,
  submitLabel,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  mode: "create" | "edit";
  defaults?: StreamFormDefaults;
  /** "invitation": after creating, continue in the Invitations tab. */
  next?: "invitation";
  /** Edit mode: link to this event's invitation and guest list. */
  invitationHref?: string;
  submitLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" });
  const v = state.values;
  const [privacy, setPrivacy] = useState<Privacy>((v?.privacy as Privacy) || defaults.privacy);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState(v?.title ?? defaults.title);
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
      {next && <input type="hidden" name="next" value={next} />}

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

      {invitationHref && (
        <Link
          href={invitationHref}
          className="group flex items-center gap-3 rounded-2xl border bg-muted/40 p-4 transition-colors hover:bg-muted"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-live to-amber-500 text-white">
            <Mail className="size-5" aria-hidden />
          </span>
          <span className="grid gap-0.5 text-sm">
            <span className="font-semibold">Invitation, venue & guest list</span>
            <span className="text-xs text-muted-foreground">
              Design the card, choose who attends in person or online, and track RSVPs in the Invitations tab.
            </span>
          </span>
          <ArrowRight className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}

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
        {submitLabel ?? (mode === "create" ? "Create stream" : "Save changes")}
      </Button>
    </form>
  );
}
