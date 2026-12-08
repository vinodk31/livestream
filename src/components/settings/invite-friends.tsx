"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { FormState } from "@/app/(auth)/actions";
import { sendAccountInvitesAction } from "@/app/(app)/settings/actions";
import { FormMessage } from "@/components/auth/form-parts";
import { CopyField } from "@/components/streams/copy-field";
import { ShareButtons } from "@/components/share/share-buttons";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function InviteFriends({
  link,
  joined,
  pending: pendingInvites,
}: {
  link: string;
  joined: { id: string; name: string }[];
  pending: { email: string; emailError: string | null }[];
}) {
  const [state, action, pending] = useActionState(sendAccountInvitesAction, { status: "idle" } as FormState);
  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <Label>Your invite link</Label>
        <CopyField value={link} label="Your invite link" />
        <p className="text-xs text-muted-foreground">Anyone who signs up with this link is linked to you.</p>
      </div>
      <div className="grid gap-2">
        <Label>Send it on WhatsApp or by text</Label>
        <ShareButtons
          title="HearthLive"
          text={`I've been using HearthLive to stream events live: one link and everyone can watch, no app needed. Try it free: ${link}`}
        />
      </div>
      <form action={action} className="grid gap-3" key={state.status === "success" ? state.message : "form"}>
        <FormMessage state={state} />
        <div className="grid gap-2">
          <Label htmlFor="invite-emails">Or send an email invitation</Label>
          <Textarea id="invite-emails" name="emails" rows={2} defaultValue={state.values?.emails} placeholder="friend@example.com, colleague@example.com" />
        </div>
        <Button type="submit" size="sm" disabled={pending} className="w-fit">
          {pending && <Loader2 className="animate-spin" aria-hidden />} Send invitations
        </Button>
      </form>
      {(joined.length > 0 || pendingInvites.length > 0) && (
        <div className="grid gap-1 text-sm">
          {joined.length > 0 && (
            <p>
              <span className="font-medium">Joined through you:</span> {joined.map((j) => j.name).join(", ")}
            </p>
          )}
          {pendingInvites.length > 0 && (
            <p className="text-muted-foreground">
              Invited, not joined yet: {pendingInvites.map((p) => p.email + (p.emailError ? " (email failed)" : "")).join(", ")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
