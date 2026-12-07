"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Copy, Loader2, Trash2, UserPlus } from "lucide-react";
import type { FormState } from "@/app/(auth)/actions";
import { inviteCohostAction, removeCohostAction } from "@/app/(app)/streams/actions";
import { FormMessage } from "@/components/auth/form-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type CohostView = { id: string; email: string; name: string | null; accepted: boolean; emailError: string | null; link: string };

export function CohostManager({ streamId, cohosts, max }: { streamId: string; cohosts: CohostView[]; max: number }) {
  const [state, action, pending] = useActionState(inviteCohostAction.bind(null, streamId), { status: "idle" } as FormState);
  const [removing, startRemove] = useTransition();
  const [copied, setCopied] = useState<string | null>(null);

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        Co-hosts can open the studio, go live, end the broadcast, manage guests and see recordings. They can&apos;t edit or delete
        the stream. Up to {max} on your plan.
      </p>
      {cohosts.length < max && (
        <form action={action} className="grid gap-2" key={state.status === "success" ? state.message : "form"}>
          <FormMessage state={state} />
          <div className="flex gap-2">
            <Input name="email" type="email" required placeholder="helper@example.com" aria-label="Co-host email" defaultValue={state.values?.email} />
            <Button type="submit" size="sm" className="h-9 shrink-0" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" aria-hidden /> : <UserPlus aria-hidden />} Invite
            </Button>
          </div>
        </form>
      )}
      {cohosts.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {cohosts.map((c) => (
            <li key={c.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid min-w-0 gap-0.5 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{c.name ?? c.email}</span>
                  <Badge variant={c.accepted ? "secondary" : "outline"}>{c.accepted ? "Co-host" : "Invited"}</Badge>
                </div>
                {c.name && <span className="truncate text-xs text-muted-foreground">{c.email}</span>}
                {c.emailError && !c.accepted && <span className="text-xs text-destructive">{c.emailError}</span>}
              </div>
              <div className="flex gap-1">
                {!c.accepted && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await navigator.clipboard.writeText(c.link).catch(() => {});
                      setCopied(c.id);
                      setTimeout(() => setCopied(null), 1500);
                    }}
                  >
                    {copied === c.id ? <Check aria-hidden /> : <Copy aria-hidden />} {copied === c.id ? "Copied" : "Copy invite link"}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  disabled={removing}
                  onClick={() => {
                    if (!confirm(`Remove ${c.email} as co-host?`)) return;
                    startRemove(async () => {
                      await removeCohostAction(streamId, c.id);
                    });
                  }}
                >
                  <Trash2 aria-hidden /> Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
