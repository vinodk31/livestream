"use client";

import { useState } from "react";
import { Check, HelpCircle, Loader2, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { MAX_PARTY_SIZE, type RsvpResponse, type RsvpView } from "@/lib/rsvp";

const choices = (inPerson: boolean): { value: RsvpResponse; label: string; icon: typeof Check }[] => [
  { value: "yes", label: inPerson ? "I'll be there" : "I'll be watching", icon: Check },
  { value: "maybe", label: "Maybe", icon: HelpCircle },
  { value: "no", label: "Can't make it", icon: X },
];

const DONE: Record<RsvpResponse, string> = {
  yes: "You're on the list!",
  maybe: "Thanks for letting us know",
  no: "Sorry you can't make it",
};

/** RSVP for guests with a personal link. Lives on the dark watch page. */
export function RsvpForm({
  slug,
  hostName,
  initial,
  inPerson = false,
}: {
  slug: string;
  hostName: string;
  initial: RsvpView | null;
  /** Worded for guests attending at the venue rather than watching online. */
  inPerson?: boolean;
}) {
  const [saved, setSaved] = useState<RsvpView | null>(initial);
  const [editing, setEditing] = useState(!initial);
  const [response, setResponse] = useState<RsvpResponse | null>(initial?.response ?? null);
  const [partySize, setPartySize] = useState(initial?.partySize ?? 1);
  const [note, setNote] = useState(initial?.note ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const host = hostName.split(" ")[0] || hostName;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!response) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/watch/${slug}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response, partySize, note }),
      });
      const body = (await res.json().catch(() => ({}))) as { rsvp?: RsvpView; message?: string };
      if (!res.ok || !body.rsvp) {
        setError(body.message ?? "Couldn't save your RSVP. Please try again.");
        return;
      }
      setSaved(body.rsvp);
      setEditing(false);
    } catch {
      setError("Couldn't save your RSVP. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  if (saved && !editing) {
    return (
      <div className="il-enter grid gap-2 rounded-2xl border border-white/10 bg-white/[0.05] p-5" aria-live="polite">
        <p className="flex items-center gap-2 font-serif text-2xl italic">
          <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-live to-amber-500 not-italic">
            <Check className="size-4" aria-hidden />
          </span>
          {DONE[saved.response]}
        </p>
        <p className="text-sm text-white/65">
          {saved.response === "no"
            ? inPerson
              ? `We'll let ${host} know. You can change your reply here if plans change.`
              : `We'll let ${host} know. You can still watch on this page if plans change.`
            : `${saved.partySize && saved.partySize > 1 ? `${saved.partySize} of you ${inPerson ? "coming" : "watching"}. ` : ""}${host} will see your reply${saved.note ? " and your note" : ""}. ${inPerson ? "See you there!" : "Come back to this page when it's time."}`}
        </p>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="w-fit text-sm font-medium text-amber-300 underline-offset-4 hover:underline"
        >
          Change my reply
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-white/10 bg-white/[0.05] p-5" noValidate>
      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-semibold">{inPerson ? "Will you be there?" : "Will you be watching?"}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {choices(inPerson).map(({ value, label, icon: Icon }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-amber-300/40",
                response === value
                  ? "border-transparent bg-white text-neutral-950"
                  : "border-white/15 bg-white/[0.04] text-white/85 hover:bg-white/10",
              )}
            >
              <input
                type="radio"
                name="rsvp"
                value={value}
                checked={response === value}
                onChange={() => setResponse(value)}
                className="sr-only"
              />
              <Icon className="size-4" aria-hidden /> {label}
            </label>
          ))}
        </div>
      </fieldset>

      {response && response !== "no" && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-4 py-3">
          <span id={`${slug}-party`} className="text-sm text-white/80">
            {inPerson ? "How many coming, including you?" : "How many watching with you?"}
          </span>
          <div className="flex items-center gap-3" role="group" aria-labelledby={`${slug}-party`}>
            <button
              type="button"
              onClick={() => setPartySize((n) => Math.max(1, n - 1))}
              disabled={partySize <= 1}
              aria-label="Fewer people"
              className="grid size-8 place-items-center rounded-full border border-white/15 hover:bg-white/10 disabled:opacity-40"
            >
              <Minus className="size-4" aria-hidden />
            </button>
            <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">
              {partySize}
            </span>
            <button
              type="button"
              onClick={() => setPartySize((n) => Math.min(MAX_PARTY_SIZE, n + 1))}
              disabled={partySize >= MAX_PARTY_SIZE}
              aria-label="More people"
              className="grid size-8 place-items-center rounded-full border border-white/15 hover:bg-white/10 disabled:opacity-40"
            >
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      )}

      {response && (
        <div className="grid gap-1.5">
          <label htmlFor={`${slug}-note`} className="text-sm text-white/80">
            A note for {host} <span className="text-white/45">(optional)</span>
          </label>
          <Textarea
            id={`${slug}-note`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder={response === "no" ? "Sending love from afar…" : "Can't wait to see you!"}
            className="rounded-xl border-white/15 bg-white/10 text-white placeholder:text-white/40"
          />
        </div>
      )}

      {error && (
        <p className="text-sm text-red-300" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="live" disabled={!response || pending} className="rounded-full px-6">
          {pending && <Loader2 className="animate-spin" aria-hidden />} Send RSVP
        </Button>
        {saved && (
          <button type="button" onClick={() => setEditing(false)} className="text-sm text-white/60 hover:text-white">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
