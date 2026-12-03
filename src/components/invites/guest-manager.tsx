"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Copy, Loader2, MailWarning, RotateCcw, Send, Trash2, UserX } from "lucide-react";
import type { FormState } from "@/app/(auth)/actions";
import {
  addGuestsAction,
  removeGuestAction,
  resendGuestAction,
  revokeGuestAction,
} from "@/app/(app)/streams/actions";
import { FormMessage } from "@/components/auth/form-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatRelative } from "@/lib/format";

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
};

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

export function GuestManager({ streamId, guests, inviteOnly }: { streamId: string; guests: GuestView[]; inviteOnly: boolean }) {
  const [state, action, pending] = useActionState(addGuestsAction.bind(null, streamId), { status: "idle" } as FormState);
  const now = new Date();
  const opened = guests.filter((g) => g.firstOpenedAt).length;
  const watched = guests.filter((g) => g.watched).length;

  return (
    <div className="grid gap-5">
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
            Each guest gets a personal link: one tap to watch{inviteOnly ? "" : ", no passcode needed"}. Names without an email
            get a link you can send yourself (WhatsApp, SMS).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="sendEmails" defaultChecked className="size-4" /> Email invitations now
          </label>
          <Button type="submit" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" aria-hidden />} Add guests
          </Button>
        </div>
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
                </div>
                <div className="flex flex-wrap gap-1">
                  {!g.revokedAt && <CopyLink link={g.link} />}
                  {!g.revokedAt && g.email && (
                    <RowAction label={g.emailedAt ? "Resend" : "Send"} icon={<Send aria-hidden />} run={() => resendGuestAction(streamId, g.id)} />
                  )}
                  {g.revokedAt ? (
                    <RowAction label="Restore" icon={<RotateCcw aria-hidden />} run={() => revokeGuestAction(streamId, g.id, false)} />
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
